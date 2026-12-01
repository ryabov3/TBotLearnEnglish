"""Add difficulty and deadline to tasks

Revision ID: 2a9f4c8e1b01
Revises: 17b3c560fa27
Create Date: 2026-12-01 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "2a9f4c8e1b01"
down_revision: Union[str, Sequence[str], None] = "17b3c560fa27"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "tasks",
        sa.Column(
            "difficulty",
            sa.String(length=20),
            nullable=False,
            server_default="easy",
        ),
    )
    op.add_column(
        "tasks",
        sa.Column("deadline", sa.DateTime(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("tasks", "deadline")
    op.drop_column("tasks", "difficulty")
