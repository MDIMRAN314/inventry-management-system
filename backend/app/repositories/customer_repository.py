from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.customer import Customer


class CustomerRepository:
    def list_active(self, db: Session) -> list[Customer]:
        return list(
            db.scalars(
                select(Customer)
                .where(Customer.is_active.is_(True))
                .order_by(Customer.created_at.desc())
            )
        )

    def get_active_by_id(self, db: Session, customer_id: UUID) -> Customer | None:
        return db.scalar(
            select(Customer).where(
                Customer.id == customer_id,
                Customer.is_active.is_(True),
            )
        )

    def get_by_email(self, db: Session, email: str) -> Customer | None:
        return db.scalar(select(Customer).where(Customer.email == email))

    def create(self, db: Session, customer: Customer) -> Customer:
        db.add(customer)
        db.flush()
        return customer

    def soft_delete(self, db: Session, customer: Customer) -> Customer:
        customer.is_active = False
        db.flush()
        return customer

