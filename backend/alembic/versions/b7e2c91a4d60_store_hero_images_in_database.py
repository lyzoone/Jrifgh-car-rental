"""Store homepage hero image bytes in PostgreSQL.

Revision ID: b7e2c91a4d60
Revises: c8d4a7e19b20
"""
from alembic import op
import sqlalchemy as sa

revision = "b7e2c91a4d60"
down_revision = "c8d4a7e19b20"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("hero_images", "image_key", existing_type=sa.Text(), nullable=True)
    op.add_column("hero_images", sa.Column("image_data", sa.LargeBinary(), nullable=True))
    op.add_column("hero_images", sa.Column("content_type", sa.String(length=50), nullable=True))


def downgrade() -> None:
    op.drop_column("hero_images", "content_type")
    op.drop_column("hero_images", "image_data")
    op.alter_column("hero_images", "image_key", existing_type=sa.Text(), nullable=False)
