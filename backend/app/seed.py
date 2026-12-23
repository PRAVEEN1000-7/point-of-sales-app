"""Seed default users and sample products.

Run manually:   python -m app.seed
It is idempotent: existing users/products (matched by email/name) are left untouched.
The backend also calls seed_if_empty() on startup when AUTO_SEED=true.
"""
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import settings
from .database import SessionLocal
from .models import ROLE_CASHIER, ROLE_SUPER_ADMIN, Product, User
from .security import hash_password

SAMPLE_PRODUCTS = [
    (
        "Butter Croissant",
        "Flaky, buttery French-style croissant baked fresh each morning.",
        "90.00",
        "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80",
    ),
    (
        "Sourdough Loaf",
        "Naturally leavened sourdough with a crisp crust and soft crumb.",
        "180.00",
        "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80",
    ),
    (
        "Chocolate Truffle Cake",
        "Rich chocolate sponge layered with silky truffle ganache (per slice).",
        "150.00",
        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80",
    ),
    (
        "Vanilla Cupcake",
        "Soft vanilla cupcake topped with swirled buttercream frosting.",
        "70.00",
        "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=600&q=80",
    ),
    (
        "Glazed Donut",
        "Classic ring donut with a sweet sugar glaze.",
        "60.00",
        "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&q=80",
    ),
    (
        "Chocolate Chip Cookies",
        "Chewy cookies loaded with Belgian chocolate chips (pack of 4).",
        "120.00",
        "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=600&q=80",
    ),
    (
        "Blueberry Muffin",
        "Moist muffin bursting with real blueberries.",
        "85.00",
        "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=600&q=80",
    ),
    (
        "Artisan Baguette",
        "Crusty traditional baguette, perfect with soups and spreads.",
        "75.00",
        "https://images.unsplash.com/photo-1549931319-a545dcf3bc73?w=600&q=80",
    ),
]


def _ensure_user(db: Session, *, name: str, email: str, password: str, role: str) -> bool:
    email = email.lower()
    if db.scalar(select(User).where(User.email == email)):
        return False
    db.add(
        User(
            name=name,
            email=email,
            role=role,
            is_active=True,
            password_hash=hash_password(password),
        )
    )
    return True


def seed(db: Session) -> dict:
    created = {"users": 0, "products": 0}

    if _ensure_user(
        db,
        name=settings.default_admin_name,
        email=settings.default_admin_email,
        password=settings.default_admin_password,
        role=ROLE_SUPER_ADMIN,
    ):
        created["users"] += 1

    if settings.seed_sample_cashier and _ensure_user(
        db,
        name=settings.default_cashier_name,
        email=settings.default_cashier_email,
        password=settings.default_cashier_password,
        role=ROLE_CASHIER,
    ):
        created["users"] += 1

    if settings.seed_sample_products:
        for name, desc, price, image in SAMPLE_PRODUCTS:
            exists = db.scalar(select(Product).where(func.lower(Product.name) == name.lower()))
            if exists:
                continue
            db.add(
                Product(
                    name=name,
                    description=desc,
                    price=Decimal(price),
                    image_url=image,
                    is_active=True,
                )
            )
            created["products"] += 1

    db.commit()
    return created


def seed_if_empty() -> dict | None:
    """Seed only when the users table is empty. Safe to call on every startup."""
    db = SessionLocal()
    try:
        has_users = db.scalar(select(func.count(User.id)))
        if has_users:
            return None
        return seed(db)
    finally:
        db.close()


def main() -> None:
    db = SessionLocal()
    try:
        result = seed(db)
        print(
            f"Seed complete. Created {result['users']} user(s) and "
            f"{result['products']} product(s)."
        )
        print(f"  Super Admin login: {settings.default_admin_email} / {settings.default_admin_password}")
        if settings.seed_sample_cashier:
            print(
                f"  Cashier login:     {settings.default_cashier_email} / {settings.default_cashier_password}"
            )
    finally:
        db.close()


if __name__ == "__main__":
    main()
