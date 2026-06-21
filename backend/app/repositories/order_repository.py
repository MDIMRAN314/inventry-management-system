from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.order import Order
from app.models.order_item import OrderItem


class OrderRepository:
    def list_all(self, db: Session) -> list[Order]:
        statement = (
            select(Order)
            .options(selectinload(Order.customer), selectinload(Order.items))
            .order_by(Order.created_at.desc())
        )
        return list(db.scalars(statement))

    def get_by_id(self, db: Session, order_id: UUID) -> Order | None:
        statement = (
            select(Order)
            .where(Order.id == order_id)
            .options(selectinload(Order.customer), selectinload(Order.items))
        )
        return db.scalar(statement)

    def get_by_id_for_update(self, db: Session, order_id: UUID) -> Order | None:
        statement = select(Order).where(Order.id == order_id).with_for_update()
        return db.scalar(statement)

    def create(self, db: Session, order: Order) -> Order:
        db.add(order)
        db.flush()
        return order

    def create_items(self, db: Session, items: list[OrderItem]) -> list[OrderItem]:
        db.add_all(items)
        db.flush()
        return items

