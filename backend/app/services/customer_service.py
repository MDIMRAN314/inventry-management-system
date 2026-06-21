from uuid import UUID

from fastapi import status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models.customer import Customer
from app.repositories.customer_repository import CustomerRepository
from app.schemas.customer import CustomerCreate


class CustomerService:
    def __init__(self, repository: CustomerRepository | None = None) -> None:
        self.repository = repository or CustomerRepository()

    def create_customer(self, db: Session, payload: CustomerCreate) -> Customer:
        existing = self.repository.get_by_email(db, payload.email)
        if existing:
            raise AppError(
                code="DUPLICATE_EMAIL",
                message="A customer with this email already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="email",
            )

        customer = Customer(**payload.model_dump())

        try:
            created = self.repository.create(db, customer)
            db.commit()
            db.refresh(created)
            return created
        except IntegrityError as exc:
            db.rollback()
            raise AppError(
                code="DUPLICATE_EMAIL",
                message="A customer with this email already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="email",
            ) from exc

    def list_customers(self, db: Session) -> list[Customer]:
        return self.repository.list_active(db)

    def get_customer(self, db: Session, customer_id: UUID) -> Customer:
        customer = self.repository.get_active_by_id(db, customer_id)
        if not customer:
            raise AppError(
                code="CUSTOMER_NOT_FOUND",
                message="Customer was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        return customer

    def delete_customer(self, db: Session, customer_id: UUID) -> None:
        customer = self.get_customer(db, customer_id)
        self.repository.soft_delete(db, customer)
        db.commit()

