"""Create homepage hero image records.

Revision ID: f6c2a91d4e70
Revises: e8f2a6c91d30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f6c2a91d4e70"
down_revision: Union[str, Sequence[str], None] = "e8f2a6c91d30"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "hero_images",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("image_key", sa.Text(), nullable=False),
        sa.Column("alt_text", sa.String(length=255), nullable=True),
        sa.Column("display_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("display_order >= 0", name="ck_hero_images_display_order_nonnegative"),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("hero_images")
