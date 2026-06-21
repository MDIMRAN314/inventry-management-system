from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.order import Order
from app.models.product import Product


class DashboardRepository:
    def count_active_products(self, db: Session) -> int:
        return db.scalar(
            select(func.count()).select_from(Product).where(Product.is_active.is_(True))
        ) or 0

    def count_active_customers(self, db: Session) -> int:
        return db.scalar(
            select(func.count())
            .select_from(Customer)
            .where(Customer.is_active.is_(True))
        ) or 0

    def count_orders(self, db: Session) -> int:
        return db.scalar(select(func.count()).select_from(Order)) or 0

    def list_low_stock_products(self, db: Session) -> list[Product]:
        statement = (
            select(Product)
            .where(
                Product.is_active.is_(True),
                Product.quantity_in_stock <= Product.reorder_level,
            )
            .order_by(Product.quantity_in_stock.asc(), Product.name.asc())
        )
        return list(db.scalars(statement))
