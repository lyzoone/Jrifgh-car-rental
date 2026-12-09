"""Add customer reviews.

Revision ID: d9c4e7a21f60
Revises: b12a8f4c9d31
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "d9c4e7a21f60"
down_revision: Union[str, Sequence[str], None] = "b12a8f4c9d31"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "reviews",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("reservation_id", sa.Uuid(), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=False),
        sa.Column("rating", sa.SmallInteger(), nullable=False),
        sa.Column("comment", sa.Text(), nullable=False),
        sa.Column("review_status", sa.String(20), server_default="Pending", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("rating >= 1 AND rating <= 5", name="ck_reviews_rating_range"),
        sa.CheckConstraint(
            "review_status IN ('Pending', 'Approved', 'Rejected')",
            name="ck_reviews_status",
        ),
        sa.ForeignKeyConstraint(["customer_id"], ["customers.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["reservation_id"], ["reservations.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("reservation_id", name="uq_reviews_reservation_id"),
    )


def downgrade() -> None:
    op.drop_table("reviews")
