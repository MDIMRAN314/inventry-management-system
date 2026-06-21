"""add customer and product detail fields

Revision ID: 202606210002
Revises: 202606210001
Create Date: 2026-06-21
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "202606210002"
down_revision: str | None = "202606210001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("customers", sa.Column("company_name", sa.String(length=150), nullable=True))
    op.add_column("customers", sa.Column("address_line", sa.String(length=255), nullable=True))
    op.add_column("customers", sa.Column("city", sa.String(length=100), nullable=True))
    op.add_column("customers", sa.Column("country", sa.String(length=100), nullable=True))

    op.add_column("products", sa.Column("category", sa.String(length=80), nullable=True))
    op.add_column("products", sa.Column("description", sa.String(length=500), nullable=True))
    op.add_column(
        "products",
        sa.Column("reorder_level", sa.Integer(), server_default=sa.text("5"), nullable=False),
    )
    op.create_check_constraint(
        "ck_products_reorder_non_negative",
        "products",
        "reorder_level >= 0",
    )


def downgrade() -> None:
    op.drop_constraint("ck_products_reorder_non_negative", "products", type_="check")
    op.drop_column("products", "reorder_level")
    op.drop_column("products", "description")
    op.drop_column("products", "category")

    op.drop_column("customers", "country")
    op.drop_column("customers", "city")
    op.drop_column("customers", "address_line")
    op.drop_column("customers", "company_name")
