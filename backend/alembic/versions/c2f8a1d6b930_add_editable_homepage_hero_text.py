"""Add editable homepage hero text.

Revision ID: c2f8a1d6b930
Revises: b7e2c91a4d60
"""
from alembic import op
import sqlalchemy as sa

revision = "c2f8a1d6b930"
down_revision = "b7e2c91a4d60"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "homepage_content",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("tagline", sa.String(length=120), nullable=False),
        sa.Column("headline", sa.String(length=180), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.execute(
        "INSERT INTO homepage_content (id, tagline, headline, description) "
        "VALUES (1, 'RENT. EXPLORE. EXPERIENCE.', 'YOUR JOURNEY. YOUR MOROCCO.', "
        "'Discover Morocco with the freedom of your own car. Choose the right vehicle, pick your location and enjoy the road.')"
    )


def downgrade() -> None:
    op.drop_table("homepage_content")
