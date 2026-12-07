"""Make pending and confirmed reservations block vehicle date overlaps.

Revision ID: c4e8a1d72f90
Revises: b12a8f4c9d31
Create Date: 2026-12-06
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "c4e8a1d72f90"
down_revision: Union[str, Sequence[str], None] = "b12a8f4c9d31"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    conflicts = bind.execute(
        sa.text(
            """
            SELECT r1.reservation_number, r2.reservation_number
            FROM reservations AS r1
            JOIN reservations AS r2
              ON r1.vehicle_id = r2.vehicle_id
             AND r1.id < r2.id
             AND r1.pickup_datetime < r2.return_datetime
             AND r1.return_datetime > r2.pickup_datetime
            WHERE r1.reservation_status IN ('Pending', 'Confirmed')
              AND r2.reservation_status IN ('Pending', 'Confirmed')
            ORDER BY r1.reservation_number, r2.reservation_number
            LIMIT 10
            """
        )
    ).all()

    if conflicts:
        pairs = ", ".join(f"{row[0]} / {row[1]}" for row in conflicts)
        raise RuntimeError(
            "Cannot enable active-reservation overlap protection while "
            f"conflicting Pending/Confirmed reservations exist: {pairs}. "
            "Resolve these reservations, then rerun the migration."
        )

    # Alembic's generic drop_constraint does not support PostgreSQL EXCLUDE
    # constraints via type_="exclude", so use PostgreSQL DDL directly.
    op.execute(
        "ALTER TABLE reservations "
        "DROP CONSTRAINT ex_reservations_no_confirmed_vehicle_overlap"
    )
    op.execute(
        """
        ALTER TABLE reservations
        ADD CONSTRAINT ex_reservations_no_active_vehicle_overlap
        EXCLUDE USING gist (
            vehicle_id WITH =,
            tstzrange(pickup_datetime, return_datetime, '[)') WITH &&
        )
        WHERE (reservation_status IN ('Pending', 'Confirmed'))
        """
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE reservations "
        "DROP CONSTRAINT ex_reservations_no_active_vehicle_overlap"
    )
    op.execute(
        """
        ALTER TABLE reservations
        ADD CONSTRAINT ex_reservations_no_confirmed_vehicle_overlap
        EXCLUDE USING gist (
            vehicle_id WITH =,
            tstzrange(pickup_datetime, return_datetime, '[)') WITH &&
        )
        WHERE (reservation_status = 'Confirmed')
        """
    )
