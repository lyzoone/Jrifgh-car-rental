"""Add vehicle door count.

Revision ID: f3a91d6c2e84
Revises: e7b2c9d14a60
Create Date: 2026-12-07
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f3a91d6c2e84"
down_revision: Union[str, Sequence[str], None] = "e7b2c9d14a60"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "vehicles",
        sa.Column("doors", sa.SmallInteger(), server_default="4", nullable=False),
    )
    op.create_check_constraint(
        "ck_vehicles_doors_positive",
        "vehicles",
        "doors > 0",
    )


def downgrade() -> None:
    op.drop_constraint("ck_vehicles_doors_positive", "vehicles", type_="check")
    op.drop_column("vehicles", "doors")
