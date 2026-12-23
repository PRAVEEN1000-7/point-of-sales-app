"""Pydantic request/response schemas with validation."""
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from .models import VALID_ROLES


# --------------------------------------------------------------------------- #
# Auth
# --------------------------------------------------------------------------- #
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# --------------------------------------------------------------------------- #
# Users
# --------------------------------------------------------------------------- #
class UserBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    role: str = Field(default="cashier")

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in VALID_ROLES:
            raise ValueError(f"role must be one of {VALID_ROLES}")
        return v


class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=128)
    is_active: bool = True


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    email: EmailStr | None = None
    role: str | None = None
    is_active: bool | None = None
    password: str | None = Field(default=None, min_length=6, max_length=128)

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str | None) -> str | None:
        if v is not None and v not in VALID_ROLES:
            raise ValueError(f"role must be one of {VALID_ROLES}")
        return v


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str
    is_active: bool
    created_at: datetime


# --------------------------------------------------------------------------- #
# Products
# --------------------------------------------------------------------------- #
class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    image_url: str | None = Field(default=None, max_length=2000)
    is_active: bool = True


class ProductCreate(ProductBase):
    @field_validator("image_url")
    @classmethod
    def image_required(cls, v: str | None) -> str | None:
        if not v or not v.strip():
            raise ValueError("Product image is required")
        return v


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    price: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    image_url: str | None = Field(default=None, max_length=2000)
    is_active: bool | None = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    price: Decimal
    image_url: str | None
    is_active: bool
    created_at: datetime


class UploadResponse(BaseModel):
    image_url: str


# --------------------------------------------------------------------------- #
# Bills
# --------------------------------------------------------------------------- #
class BillItemIn(BaseModel):
    product_id: int
    quantity: int = Field(gt=0, le=1000)


class BillCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=150)
    customer_contact: str = Field(min_length=3, max_length=40)
    items: list[BillItemIn] = Field(min_length=1)
    idempotency_key: str | None = Field(default=None, max_length=64)


class BillItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int | None
    product_name: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal


class BillOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    bill_number: str
    customer_name: str
    customer_contact: str
    total_amount: Decimal
    created_at: datetime
    created_by_id: int
    created_by_name: str | None = None
    items: list[BillItemOut] = []


class BillListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    bill_number: str
    customer_name: str
    customer_contact: str
    total_amount: Decimal
    created_at: datetime
    created_by_name: str | None = None
    item_count: int = 0


# --------------------------------------------------------------------------- #
# Dashboard
# --------------------------------------------------------------------------- #
class DashboardSummary(BaseModel):
    todays_sales: Decimal
    todays_orders: int
    most_sold_product: str | None
    most_sold_quantity: int
    best_sales_day: str | None
    best_sales_day_amount: Decimal
    total_sales: Decimal
    total_orders: int
    sales_last_7_days: list["DayPoint"]
    top_products: list["ProductPoint"]


class DayPoint(BaseModel):
    date: str
    amount: Decimal
    orders: int


class ProductPoint(BaseModel):
    name: str
    quantity: int


TokenResponse.model_rebuild()
DashboardSummary.model_rebuild()
