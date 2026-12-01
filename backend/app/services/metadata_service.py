"""Service layer for dashboard filter metadata."""

from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models.agriculture import AgriculturalRecord, Crop, District, RainfallRecord, State
from app.schemas.common import YearOptions
from app.schemas.metadata import (
    CropOption,
    DistrictOption,
    MetadataFiltersResponse,
    NamedOption,
    UnitOptions,
)
from app.utils.serialization import to_native


def get_metadata_filters(db: Session, state_id: Optional[int] = None) -> MetadataFiltersResponse:
    if state_id is not None and db.get(State, state_id) is None:
        raise NotFoundError(f"State with id {state_id} was not found.")

    states = db.execute(
        select(State.id, State.state_name).order_by(State.state_name.asc())
    ).all()

    district_stmt = select(District.id, District.state_id, District.district_name)
    if state_id is not None:
        district_stmt = district_stmt.where(District.state_id == state_id)
    district_stmt = district_stmt.order_by(District.state_id.asc(), District.district_name.asc())
    districts = db.execute(district_stmt).all()

    crops = db.execute(
        select(Crop.id, Crop.crop_name, Crop.crop_category, Crop.is_aggregate).order_by(Crop.crop_name.asc())
    ).all()

    seasons = db.execute(
        select(AgriculturalRecord.season)
        .distinct()
        .order_by(AgriculturalRecord.season.asc())
    ).scalars().all()

    agri_years = db.execute(
        select(AgriculturalRecord.year)
        .distinct()
        .order_by(AgriculturalRecord.year.asc())
    ).scalars().all()

    rainfall_years = db.execute(
        select(RainfallRecord.year)
        .distinct()
        .order_by(RainfallRecord.year.asc())
    ).scalars().all()

    area_units = db.execute(
        select(AgriculturalRecord.area_unit).distinct().order_by(AgriculturalRecord.area_unit.asc())
    ).scalars().all()
    production_units = db.execute(
        select(AgriculturalRecord.production_unit).distinct().order_by(AgriculturalRecord.production_unit.asc())
    ).scalars().all()
    yield_units = db.execute(
        select(AgriculturalRecord.yield_unit).distinct().order_by(AgriculturalRecord.yield_unit.asc())
    ).scalars().all()

    agri_year_values = [int(year) for year in agri_years]
    rainfall_year_values = [int(year) for year in rainfall_years]

    return MetadataFiltersResponse(
        states=[NamedOption(id=int(s.id), name=str(s.state_name)) for s in states],
        districts=[
            DistrictOption(id=int(d.id), state_id=int(d.state_id), name=str(d.district_name))
            for d in districts
        ],
        crops=[
            CropOption(
                id=int(c.id),
                name=str(c.crop_name),
                category=to_native(c.crop_category),
                is_aggregate=bool(c.is_aggregate),
            )
            for c in crops
        ],
        seasons=[str(season) for season in seasons],
        years=YearOptions(
            min=agri_year_values[0] if agri_year_values else None,
            max=agri_year_values[-1] if agri_year_values else None,
            values=agri_year_values,
        ),
        rainfall_years=YearOptions(
            min=rainfall_year_values[0] if rainfall_year_values else None,
            max=rainfall_year_values[-1] if rainfall_year_values else None,
            values=rainfall_year_values,
        ),
        units=UnitOptions(
            area_units=[str(unit) for unit in area_units],
            production_units=[str(unit) for unit in production_units],
            yield_units=[str(unit) for unit in yield_units],
            rainfall_units=["Millimetres (mm)"],
        ),
        geographic_notes=[
            "Crop statistics are district-level and identified by the composite (state, district) pair.",
            "Rainfall statistics are state-level values mapped from IMD meteorological subdivisions; "
            "no district-level rainfall measurements exist in this dataset.",
            "Coconut production is measured in number of nuts, not tonnes, and is excluded from "
            "field-crop rankings and aggregate field-crop yield.",
            "Cotton (lint), jute, mesta and sannhemp are reported by DES in bales and converted to "
            "tonnes during preprocessing (170 kg per cotton bale, 180 kg per jute, mesta or sannhemp bale).",
            "Crops flagged is_aggregate (Total foodgrain, Pulses total, Oilseeds total) are DES summary "
            "rows; they are excluded from cross-crop totals and only appear when selected directly.",
        ],
    )
