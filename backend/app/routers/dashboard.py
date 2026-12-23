"""Dashboard summary endpoint: today's sales/orders, most sold product, best day + charts."""
from datetime import date, datetime, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Bill, BillItem, User
from ..schemas import DashboardSummary, DayPoint, ProductPoint

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = date.today()

    # Today's sales & orders
    todays_sales = db.scalar(
        select(func.coalesce(func.sum(Bill.total_amount), 0)).where(
            func.date(Bill.created_at) == today
        )
    ) or Decimal("0")
    todays_orders = db.scalar(
        select(func.count(Bill.id)).where(func.date(Bill.created_at) == today)
    ) or 0

    # Totals (all time)
    total_sales = db.scalar(select(func.coalesce(func.sum(Bill.total_amount), 0))) or Decimal("0")
    total_orders = db.scalar(select(func.count(Bill.id))) or 0

    # Most sold product (by total quantity)
    most_sold_row = db.execute(
        select(BillItem.product_name, func.sum(BillItem.quantity).label("qty"))
        .group_by(BillItem.product_name)
        .order_by(func.sum(BillItem.quantity).desc())
        .limit(1)
    ).first()
    most_sold_product = most_sold_row[0] if most_sold_row else None
    most_sold_quantity = int(most_sold_row[1]) if most_sold_row else 0

    # Best sales day (date with highest total sales)
    best_day_row = db.execute(
        select(
            func.date(Bill.created_at).label("d"),
            func.sum(Bill.total_amount).label("amt"),
        )
        .group_by(func.date(Bill.created_at))
        .order_by(func.sum(Bill.total_amount).desc())
        .limit(1)
    ).first()
    best_sales_day = best_day_row[0].isoformat() if best_day_row else None
    best_sales_day_amount = Decimal(str(best_day_row[1])) if best_day_row else Decimal("0")

    # Sales for the last 7 days (for the line/bar chart)
    start = today - timedelta(days=6)
    rows = db.execute(
        select(
            func.date(Bill.created_at).label("d"),
            func.sum(Bill.total_amount).label("amt"),
            func.count(Bill.id).label("orders"),
        )
        .where(func.date(Bill.created_at) >= start)
        .group_by(func.date(Bill.created_at))
    ).all()
    by_day = {r[0].isoformat(): (Decimal(str(r[1])), int(r[2])) for r in rows}
    sales_last_7_days = []
    for i in range(7):
        d = (start + timedelta(days=i)).isoformat()
        amt, orders = by_day.get(d, (Decimal("0"), 0))
        sales_last_7_days.append(DayPoint(date=d, amount=amt, orders=orders))

    # Top 5 products by quantity (for the bar chart)
    top_rows = db.execute(
        select(BillItem.product_name, func.sum(BillItem.quantity).label("qty"))
        .group_by(BillItem.product_name)
        .order_by(func.sum(BillItem.quantity).desc())
        .limit(5)
    ).all()
    top_products = [ProductPoint(name=r[0], quantity=int(r[1])) for r in top_rows]

    return DashboardSummary(
        todays_sales=Decimal(str(todays_sales)),
        todays_orders=int(todays_orders),
        most_sold_product=most_sold_product,
        most_sold_quantity=most_sold_quantity,
        best_sales_day=best_sales_day,
        best_sales_day_amount=best_sales_day_amount,
        total_sales=Decimal(str(total_sales)),
        total_orders=int(total_orders),
        sales_last_7_days=sales_last_7_days,
        top_products=top_products,
    )
