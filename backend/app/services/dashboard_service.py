from sqlalchemy.orm import Session

from app.repositories.dashboard_repository import DashboardRepository
from app.schemas.dashboard import DashboardSummaryResponse


class DashboardService:
    def __init__(self, repository: DashboardRepository | None = None) -> None:
        self.repository = repository or DashboardRepository()

    def get_summary(self, db: Session) -> DashboardSummaryResponse:
        return DashboardSummaryResponse(
            total_products=self.repository.count_active_products(db),
            total_customers=self.repository.count_active_customers(db),
            total_orders=self.repository.count_orders(db),
            low_stock_products=self.repository.list_low_stock_products(db),
        )
