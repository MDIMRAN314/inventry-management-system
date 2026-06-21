from uuid import UUID

from pydantic import BaseModel, ConfigDict


class LowStockProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    sku: str
    category: str | None
    quantity_in_stock: int
    reorder_level: int


class DashboardSummaryResponse(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_products: list[LowStockProductResponse]
