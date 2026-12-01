"""crops.is_aggregate flag for DES summary rows

Revision ID: 002_crop_is_aggregate
Revises: 001_initial_schema
Create Date: 2026-12-01 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '002_crop_is_aggregate'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

AGGREGATE_CROP_NAMES = ('Total foodgrain', 'Pulses total', 'Oilseeds total')


def upgrade() -> None:
    op.add_column(
        'crops',
        sa.Column('is_aggregate', sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    crops = sa.table('crops', sa.column('crop_name', sa.String), sa.column('is_aggregate', sa.Boolean))
    op.execute(
        crops.update()
        .where(crops.c.crop_name.in_(AGGREGATE_CROP_NAMES))
        .values(is_aggregate=True)
    )


def downgrade() -> None:
    op.drop_column('crops', 'is_aggregate')
