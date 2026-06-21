from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.product import Product


class ProductRepository:
    def list_active(self, db: Session) -> list[Product]:
        return list(
            db.scalars(
                select(Product)
                .where(Product.is_active.is_(True))
                .order_by(Product.created_at.desc())
            )
        )

    def get_active_by_id(self, db: Session, product_id: UUID) -> Product | None:
        return db.scalar(
            select(Product).where(
                Product.id == product_id,
                Product.is_active.is_(True),
            )
        )

    def get_by_id(self, db: Session, product_id: UUID) -> Product | None:
        return db.get(Product, product_id)

    def get_by_sku(self, db: Session, sku: str) -> Product | None:
        return db.scalar(select(Product).where(Product.sku == sku))

    def create(self, db: Session, product: Product) -> Product:
        db.add(product)
        db.flush()
        return product

    def soft_delete(self, db: Session, product: Product) -> Product:
        product.is_active = False
        db.flush()
        return product

    def get_active_by_ids_for_update(
        self,
        db: Session,
        product_ids: list[UUID],
    ) -> list[Product]:
        statement = (
            select(Product)
            .where(
                Product.id.in_(product_ids),
                Product.is_active.is_(True),
            )
            .with_for_update()
        )
        return list(db.scalars(statement))

