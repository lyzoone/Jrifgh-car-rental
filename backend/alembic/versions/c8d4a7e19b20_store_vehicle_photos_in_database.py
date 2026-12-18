"""Store uploaded vehicle photo bytes in PostgreSQL.

Revision ID: c8d4a7e19b20
Revises: f6c2a91d4e70
"""
from alembic import op
import sqlalchemy as sa


revision = "c8d4a7e19b20"
down_revision = "f6c2a91d4e70"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("vehicle_photos", sa.Column("image_data", sa.LargeBinary(), nullable=True))
    op.add_column("vehicle_photos", sa.Column("content_type", sa.String(length=50), nullable=True))


def downgrade() -> None:
    op.drop_column("vehicle_photos", "content_type")
    op.drop_column("vehicle_photos", "image_data")
