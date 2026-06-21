from uuid import UUID

from fastapi import status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models.product import Product
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductCreate, ProductUpdate


class ProductService:
    def __init__(self, repository: ProductRepository | None = None) -> None:
        self.repository = repository or ProductRepository()

    def create_product(self, db: Session, payload: ProductCreate) -> Product:
        existing = self.repository.get_by_sku(db, payload.sku)
        if existing:
            raise AppError(
                code="DUPLICATE_SKU",
                message="A product with this SKU already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="sku",
            )

        product = Product(**payload.model_dump())

        try:
            created = self.repository.create(db, product)
            db.commit()
            db.refresh(created)
            return created
        except IntegrityError as exc:
            db.rollback()
            raise AppError(
                code="DUPLICATE_SKU",
                message="A product with this SKU already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="sku",
            ) from exc

    def list_products(self, db: Session) -> list[Product]:
        return self.repository.list_active(db)

    def get_product(self, db: Session, product_id: UUID) -> Product:
        product = self.repository.get_active_by_id(db, product_id)
        if not product:
            raise AppError(
                code="PRODUCT_NOT_FOUND",
                message="Product was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        return product

    def update_product(
        self,
        db: Session,
        product_id: UUID,
        payload: ProductUpdate,
    ) -> Product:
        product = self.get_product(db, product_id)
        values = payload.model_dump(exclude_unset=True)

        if "sku" in values and values["sku"] != product.sku:
            existing = self.repository.get_by_sku(db, values["sku"])
            if existing:
                raise AppError(
                    code="DUPLICATE_SKU",
                    message="A product with this SKU already exists.",
                    status_code=status.HTTP_409_CONFLICT,
                    field="sku",
                )

        for key, value in values.items():
            setattr(product, key, value)

        try:
            db.commit()
            db.refresh(product)
            return product
        except IntegrityError as exc:
            db.rollback()
            raise AppError(
                code="DUPLICATE_SKU",
                message="A product with this SKU already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="sku",
            ) from exc

    def delete_product(self, db: Session, product_id: UUID) -> None:
        product = self.get_product(db, product_id)
        self.repository.soft_delete(db, product)
        db.commit()

