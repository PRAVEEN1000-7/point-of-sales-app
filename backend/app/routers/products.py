"""Product Master endpoints.

- Reads of active products are available to any authenticated user (needed by POS).
- All writes (create/update) and listing of all products are Super Admin only.
"""
import os
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user, require_super_admin
from ..models import Product, User
from ..schemas import ProductCreate, ProductOut, ProductUpdate, UploadResponse

router = APIRouter(prefix="/api/products", tags=["products"])

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


@router.get("", response_model=list[ProductOut])
def list_products(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List products.

    - Cashiers may only ever see active products (POS grid).
    - Super Admins see everything unless active_only is requested.
    """
    from ..models import ROLE_SUPER_ADMIN

    stmt = select(Product).order_by(Product.created_at.desc())
    if active_only or current_user.role != ROLE_SUPER_ADMIN:
        stmt = select(Product).where(Product.is_active.is_(True)).order_by(Product.name)
    return db.scalars(stmt).all()


@router.post(
    "/upload-image",
    response_model=UploadResponse,
    dependencies=[Depends(require_super_admin)],
)
async def upload_image(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image type. Use JPG, PNG, WEBP or GIF.",
        )
    contents = await file.read()
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image too large (max 5 MB).",
        )

    ext = ALLOWED_IMAGE_TYPES[file.content_type]
    filename = f"{uuid.uuid4().hex}{ext}"
    os.makedirs(settings.upload_dir, exist_ok=True)
    dest = os.path.join(settings.upload_dir, filename)
    with open(dest, "wb") as f:
        f.write(contents)

    # Served statically by the backend at /static/uploads/<filename>
    rel_url = f"/static/uploads/{filename}"
    return UploadResponse(image_url=rel_url)


@router.post(
    "",
    response_model=ProductOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_super_admin)],
)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    product = Product(
        name=payload.name.strip(),
        description=(payload.description or "").strip() or None,
        price=payload.price,
        image_url=payload.image_url,
        is_active=payload.is_active,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/{product_id}", response_model=ProductOut)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from ..models import ROLE_SUPER_ADMIN

    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if current_user.role != ROLE_SUPER_ADMIN and not product.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


@router.put(
    "/{product_id}",
    response_model=ProductOut,
    dependencies=[Depends(require_super_admin)],
)
def update_product(product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    data = payload.model_dump(exclude_unset=True)
    if "name" in data and data["name"]:
        product.name = data["name"].strip()
    if "description" in data:
        product.description = (data["description"] or "").strip() or None
    if "price" in data and data["price"] is not None:
        product.price = data["price"]
    if "image_url" in data and data["image_url"]:
        product.image_url = data["image_url"]
    if "is_active" in data and data["is_active"] is not None:
        product.is_active = data["is_active"]

    db.commit()
    db.refresh(product)
    return product
