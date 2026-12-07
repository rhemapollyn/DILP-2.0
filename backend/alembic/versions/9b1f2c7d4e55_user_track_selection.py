"""Persist a learner's chosen track on the account.

Revision ID: 9b1f2c7d4e55
Revises: 32e0200f3e7a
Create Date: 2026-11-26
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "9b1f2c7d4e55"
down_revision = "32e0200f3e7a"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("selected_track_id", sa.Integer(), nullable=True))
    op.add_column("users", sa.Column("track_selected_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index("ix_users_selected_track_id", "users", ["selected_track_id"])
    op.create_foreign_key(
        "fk_users_selected_track_id",
        "users",
        "tracks",
        ["selected_track_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_users_selected_track_id", "users", type_="foreignkey")
    op.drop_index("ix_users_selected_track_id", table_name="users")
    op.drop_column("users", "track_selected_at")
    op.drop_column("users", "selected_track_id")
