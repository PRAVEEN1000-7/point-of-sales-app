"""Point of Sale billing endpoints: create bills, list billing history, view a bill."""
from datetime import date, datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..deps import get_current_user
from ..models import Bill, BillItem, Product, User
from ..schemas import BillCreate, BillListItem, BillOut

router = APIRouter(prefix="/api/bills", tags=["bills"])


def _generate_bill_number(db: Session) -> str:
    """MEC-YYYYMMDD-#### where #### is that day's sequential count."""
    today = datetime.now()
    prefix = f"MEC-{today:%Y%m%d}-"
    count_today = db.scalar(
        select(func.count(Bill.id)).where(Bill.bill_number.like(f"{prefix}%"))
    )
    return f"{prefix}{(count_today or 0) + 1:04d}"


def _serialize(bill: Bill) -> BillOut:
    out = BillOut.model_validate(bill)
    out.created_by_name = bill.created_by.name if bill.created_by else None
    return out


@router.post("", response_model=BillOut, status_code=status.HTTP_201_CREATED)
def create_bill(
    payload: BillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # --- Duplicate prevention: return the existing bill for a repeated submit. ---
    if payload.idempotency_key:
        existing = db.scalar(
            select(Bill)
            .options(selectinload(Bill.items), selectinload(Bill.created_by))
            .where(Bill.idempotency_key == payload.idempotency_key)
        )
        if existing:
            return _serialize(existing)

    # --- Build line items from live product data (price captured at sale time). ---
    product_ids = [i.product_id for i in payload.items]
    products = {
        p.id: p
        for p in db.scalars(select(Product).where(Product.id.in_(product_ids))).all()
    }

    items: list[BillItem] = []
    total = Decimal("0.00")
    for line in payload.items:
        product = products.get(line.product_id)
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product {line.product_id} does not exist.",
            )
        if not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"'{product.name}' is no longer available.",
            )
        unit_price = Decimal(str(product.price))
        line_total = (unit_price * line.quantity).quantize(Decimal("0.01"))
        total += line_total
        items.append(
            BillItem(
                product_id=product.id,
                product_name=product.name,
                quantity=line.quantity,
                unit_price=unit_price,
                line_total=line_total,
            )
        )

    bill = Bill(
        bill_number=_generate_bill_number(db),
        customer_name=payload.customer_name.strip(),
        customer_contact=payload.customer_contact.strip(),
        total_amount=total.quantize(Decimal("0.01")),
        idempotency_key=payload.idempotency_key,
        created_by_id=current_user.id,
        items=items,
    )
    db.add(bill)
    try:
        db.commit()
    except IntegrityError:
        # A concurrent request with the same idempotency key won the race.
        db.rollback()
        if payload.idempotency_key:
            existing = db.scalar(
                select(Bill)
                .options(selectinload(Bill.items), selectinload(Bill.created_by))
                .where(Bill.idempotency_key == payload.idempotency_key)
            )
            if existing:
                return _serialize(existing)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not save the bill. Please try again.",
        )

    db.refresh(bill)
    return _serialize(bill)


@router.get("", response_model=list[BillListItem])
def list_bills(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    search: str | None = Query(default=None),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    stmt = (
        select(Bill)
        .options(selectinload(Bill.created_by), selectinload(Bill.items))
        .order_by(Bill.created_at.desc())
    )
    if search:
        like = f"%{search.strip()}%"
        stmt = stmt.where(
            (Bill.bill_number.ilike(like))
            | (Bill.customer_name.ilike(like))
            | (Bill.customer_contact.ilike(like))
        )
    if date_from:
        stmt = stmt.where(func.date(Bill.created_at) >= date_from)
    if date_to:
        stmt = stmt.where(func.date(Bill.created_at) <= date_to)

    bills = db.scalars(stmt.limit(limit).offset(offset)).all()
    result = []
    for b in bills:
        item = BillListItem.model_validate(b)
        item.created_by_name = b.created_by.name if b.created_by else None
        item.item_count = len(b.items)
        result.append(item)
    return result


@router.get("/{bill_id}", response_model=BillOut)
def get_bill(
    bill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bill = db.scalar(
        select(Bill)
        .options(selectinload(Bill.items), selectinload(Bill.created_by))
        .where(Bill.id == bill_id)
    )
    if bill is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found")
    return _serialize(bill)
