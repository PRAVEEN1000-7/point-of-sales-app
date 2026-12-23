"""FastAPI application entrypoint for Mecandria POS."""
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .routers import auth, bills, dashboard, products, users

logger = logging.getLogger("mecandria_pos")

app = FastAPI(
    title="Mecandria POS API",
    version="1.0.0",
    description="Standalone bakery Point of Sale backend (independent of Mecandria ERP).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded product images from /static
os.makedirs(settings.upload_dir, exist_ok=True)
static_root = os.path.dirname(os.path.abspath(settings.upload_dir)) if os.path.isabs(
    settings.upload_dir
) else "static"
os.makedirs(static_root, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_root), name="static")

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(products.router)
app.include_router(bills.router)
app.include_router(dashboard.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok", "app": "Mecandria POS"}


@app.on_event("startup")
def on_startup():
    if settings.auto_seed:
        try:
            from .seed import seed_if_empty

            result = seed_if_empty()
            if result:
                logger.info(
                    "Auto-seeded %s user(s) and %s product(s).",
                    result["users"],
                    result["products"],
                )
        except Exception as exc:  # pragma: no cover - startup convenience only
            logger.warning(
                "Auto-seed skipped (run migrations first?): %s", exc
            )
