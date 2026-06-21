from decimal import Decimal
from uuid import UUID

from fastapi import status
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models.order import Order, OrderStatus
from app.models.order_item import OrderItem
from app.models.product import Product
from app.repositories.customer_repository import CustomerRepository
from app.repositories.order_repository import OrderRepository
from app.repositories.product_repository import ProductRepository
from app.schemas.order import OrderCreate


class OrderService:
    def __init__(
        self,
        order_repository: OrderRepository | None = None,
        customer_repository: CustomerRepository | None = None,
        product_repository: ProductRepository | None = None,
    ) -> None:
        self.order_repository = order_repository or OrderRepository()
        self.customer_repository = customer_repository or CustomerRepository()
        self.product_repository = product_repository or ProductRepository()

    def create_order(self, db: Session, payload: OrderCreate) -> Order:
        customer = self.customer_repository.get_active_by_id(db, payload.customer_id)
        if not customer:
            raise AppError(
                code="CUSTOMER_NOT_FOUND",
                message="Customer was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )

        requested_product_ids = [item.product_id for item in payload.items]
        products = self.product_repository.get_active_by_ids_for_update(
            db,
            requested_product_ids,
        )
        products_by_id: dict[UUID, Product] = {product.id: product for product in products}

        for item in payload.items:
            if item.product_id not in products_by_id:
                raise AppError(
                    code="PRODUCT_NOT_FOUND",
                    message="One or more products were not found.",
                    status_code=status.HTTP_404_NOT_FOUND,
                    field="items",
                )

        for item in payload.items:
            product = products_by_id[item.product_id]
            if item.quantity > product.quantity_in_stock:
                raise AppError(
                    code="INSUFFICIENT_STOCK",
                    message=(
                        f"Insufficient stock for {product.name}. "
                        f"Available: {product.quantity_in_stock}."
                    ),
                    status_code=status.HTTP_409_CONFLICT,
                    field="items",
                )

        total_amount = Decimal("0.00")
        order_items: list[OrderItem] = []

        order = Order(
            customer_id=customer.id,
            customer=customer,
            total_amount=total_amount,
            status=OrderStatus.CREATED.value,
        )
        self.order_repository.create(db, order)

        for item in payload.items:
            product = products_by_id[item.product_id]
            line_total = Decimal(product.price) * item.quantity
            total_amount += line_total
            product.quantity_in_stock -= item.quantity
            order_items.append(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    product_name_snapshot=product.name,
                    sku_snapshot=product.sku,
                    unit_price=product.price,
                    quantity=item.quantity,
                    line_total=line_total,
                )
            )

        order.total_amount = total_amount
        self.order_repository.create_items(db, order_items)

        db.commit()
        return self.get_order(db, order.id)

    def list_orders(self, db: Session) -> list[Order]:
        return self.order_repository.list_all(db)

    def get_order(self, db: Session, order_id: UUID) -> Order:
        order = self.order_repository.get_by_id(db, order_id)
        if not order:
            raise AppError(
                code="ORDER_NOT_FOUND",
                message="Order was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        return order

    def cancel_order(self, db: Session, order_id: UUID) -> Order:
        order = self.order_repository.get_by_id_for_update(db, order_id)
        if not order:
            raise AppError(
                code="ORDER_NOT_FOUND",
                message="Order was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )

        if order.status == OrderStatus.CANCELLED.value:
            raise AppError(
                code="ORDER_ALREADY_CANCELLED",
                message="Order is already cancelled.",
                status_code=status.HTTP_409_CONFLICT,
            )

        order = self.get_order(db, order_id)
        product_ids = [item.product_id for item in order.items]
        products = self.product_repository.get_active_by_ids_for_update(db, product_ids)
        products_by_id = {product.id: product for product in products}

        for item in order.items:
            product = products_by_id.get(item.product_id)
            if product:
                product.quantity_in_stock += item.quantity

        order.status = OrderStatus.CANCELLED.value
        db.commit()
        return self.get_order(db, order.id)

