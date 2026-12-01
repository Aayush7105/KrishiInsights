"""Downloadable reports: the filtered summary PDF and the full records CSV."""

import csv
import io
import re
from dataclasses import dataclass, field
from typing import Iterator, List, Optional, Tuple

from reportlab.lib.units import mm
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.models.agriculture import Crop, District, State
from app.schemas.analytics import AnnualTrendPoint, StateSensitivityItem
from app.services import analytics_service, records_service
from app.services import report_pdf as pdf
from ml.src.analytics.agricultural_eda import get_annual_production_trends
from scripts.preprocess_data import BALE_WEIGHT_KG

SOURCE_LINE = (
    "Sources: DES, Ministry of Agriculture & Farmers Welfare (data.gov.in), district crop statistics 1997–2015; "
    "IMD subdivision rainfall 1901–2015."
)
CSV_PAGE_SIZE = 10_000
TOP_LIMIT = 10
COCONUT_PRODUCTION_UNIT = "nuts"
COCONUT_YIELD_UNIT = "nuts/ha"

CSV_COLUMNS = [
    "record_id", "state", "district", "crop", "crop_category", "season", "year",
    "area", "area_unit", "production", "production_unit", "source_production_unit",
    "yield", "yield_unit",
]


@dataclass
class ReportFilters:
    state_id: Optional[int] = None
    crop_id: Optional[int] = None
    season: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    district_id: Optional[int] = None
    year: Optional[int] = None


@dataclass
class ResolvedFilters:
    raw: ReportFilters
    state: Optional[State] = None
    crop: Optional[Crop] = None
    district: Optional[District] = None
    year_range: Optional[Tuple[int, int]] = None
    labels: List[Tuple[str, str]] = field(default_factory=list)

    @property
    def is_coconut(self) -> bool:
        return self.crop is not None and self.crop.crop_name.lower() == "coconut"

    @property
    def units(self) -> Tuple[str, str]:
        return (COCONUT_PRODUCTION_UNIT, COCONUT_YIELD_UNIT) if self.is_coconut else ("t", "t/ha")


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def _year_label(filters: ReportFilters) -> Optional[str]:
    if filters.year is not None:
        return str(filters.year)
    if filters.start_year is not None and filters.end_year is not None:
        return f"{filters.start_year}-{filters.end_year}"
    if filters.start_year is not None:
        return f"from-{filters.start_year}"
    if filters.end_year is not None:
        return f"to-{filters.end_year}"
    return None


def report_filename(db: Session, kind: str, filters: ReportFilters, extension: str) -> str:
    parts = [f"krishiinsights_{kind}"]
    for model, value in ((State, filters.state_id), (District, filters.district_id)):
        if value is not None and (row := db.get(model, value)) is not None:
            parts.append(_slug(row.state_name if model is State else row.district_name))
    if filters.crop_id is not None and (crop := db.get(Crop, filters.crop_id)) is not None:
        parts.append(_slug(crop.crop_name))
    if filters.season:
        parts.append(_slug(filters.season))
    if (years := _year_label(filters)) is not None:
        parts.append(years)
    parts.append(pdf.generated_at().strftime("%Y-%m-%d"))
    return "_".join(parts) + f".{extension}"


# ---------------------------------------------------------------------------
# Records CSV
# ---------------------------------------------------------------------------

def _source_production_unit(crop_name: str, production_unit: str) -> str:
    weight = BALE_WEIGHT_KG.get(crop_name)
    return f"Bales of {weight} kg" if weight else production_unit


def _csv_line(values: List[object]) -> str:
    buffer = io.StringIO()
    csv.writer(buffer, lineterminator="\n").writerow(values)
    return buffer.getvalue()


def validate_records_query(db: Session, filters: ReportFilters, sort_by: str, sort_order: str) -> int:
    """Runs the explorer's own validation and returns the number of matching records."""
    response = records_service.get_records(
        db, **vars(filters), sort_by=sort_by, sort_order=sort_order, page=1, page_size=1,
    )
    return response.pagination.total_records


def stream_records_csv(filters: ReportFilters, sort_by: str, sort_order: str, total: int) -> Iterator[str]:
    yield "﻿" + _csv_line(CSV_COLUMNS)
    pages = (total + CSV_PAGE_SIZE - 1) // CSV_PAGE_SIZE
    with SessionLocal() as db:
        for page in range(1, pages + 1):
            response = records_service.get_records(
                db, **vars(filters), sort_by=sort_by, sort_order=sort_order, page=page, page_size=CSV_PAGE_SIZE,
            )
            chunk = io.StringIO()
            writer = csv.writer(chunk, lineterminator="\n")
            for item in response.items:
                writer.writerow([
                    item.id, item.state_name, item.district_name, item.crop_name, item.crop_category or "",
                    item.season, item.year, item.area, item.area_unit, item.production, item.production_unit,
                    _source_production_unit(item.crop_name, item.production_unit),
                    item.yield_amount, item.yield_unit,
                ])
            yield chunk.getvalue()


# ---------------------------------------------------------------------------
# Summary PDF
# ---------------------------------------------------------------------------

def _resolve(db: Session, filters: ReportFilters) -> ResolvedFilters:
    resolved = ResolvedFilters(raw=filters)
    if filters.state_id is not None:
        resolved.state = analytics_service._resolve_state(db, filters.state_id)
    if filters.crop_id is not None:
        resolved.crop = analytics_service._resolve_crop(db, filters.crop_id)
    resolved.year_range = analytics_service._resolve_year_range(db, filters.start_year, filters.end_year)

    resolved.labels = [
        ("State", resolved.state.state_name if resolved.state else "All states"),
        ("Crop", resolved.crop.crop_name if resolved.crop else "All crops"),
        ("Season", filters.season or "All seasons"),
        ("Years", f"{resolved.year_range[0]}–{resolved.year_range[1]}" if resolved.year_range else "All years"),
    ]
    return resolved


def _scope_title(resolved: ResolvedFilters) -> str:
    parts = [
        resolved.crop.crop_name if resolved.crop else "All crops",
        resolved.state.state_name if resolved.state else "India",
    ]
    if resolved.raw.season:
        parts.append(resolved.raw.season)
    if resolved.year_range:
        parts.append(f"{resolved.year_range[0]}–{resolved.year_range[1]}")
    return " · ".join(parts)


def _trend_points(db: Session, resolved: ResolvedFilters) -> Tuple[List[AnnualTrendPoint], str]:
    filters = resolved.raw
    trends = analytics_service.get_annual_trends(
        db,
        crop_id=filters.crop_id,
        state_id=filters.state_id,
        season=filters.season,
        start_year=filters.start_year,
        end_year=filters.end_year,
    )
    if not resolved.is_coconut:
        return trends.points, trends.partial_year_note
    with analytics_service.analytics_session(db):
        df = get_annual_production_trends(
            unit_filter=analytics_service.COCONUT_YIELD_UNIT,
            crop_name=resolved.crop.crop_name,
            state_name=resolved.state.state_name if resolved.state else None,
            season=filters.season,
            year_range=resolved.year_range,
        )
    return analytics_service._annual_points(df), trends.partial_year_note


def _sum(values: List[Optional[float]]) -> Optional[float]:
    present = [value for value in values if value is not None]
    return sum(present) if present else None


def _partial_years(points: List[AnnualTrendPoint]) -> List[int]:
    return [point.year for point in points if point.is_partial_year]


def _summary_section(resolved: ResolvedFilters, points: List[AnnualTrendPoint], matching_records: int) -> list:
    production_unit, yield_unit = resolved.units
    nuts = resolved.is_coconut
    production = _sum([point.production for point in points])
    area = _sum([point.area for point in points])
    aggregate_yield = production / area if production is not None and area else None
    included_records = sum(point.record_count for point in points)
    complete = [point for point in points if not point.is_partial_year]
    partial_records = sum(point.record_count for point in points if point.is_partial_year)
    first, last = (complete[0], complete[-1]) if complete else (None, None)

    story = [
        pdf.heading("Summary"),
        pdf.stat_tiles([
            ("Production", pdf.fmt_compact(production), production_unit),
            ("Cultivated area", pdf.fmt_compact(area), "ha"),
            ("Aggregate yield", pdf.fmt_yield(aggregate_yield, nuts), yield_unit),
            ("Records in totals", pdf.fmt_number(included_records), ""),
        ]),
        pdf.gap(2),
    ]
    rows = [
        ("Total production", f"{pdf.fmt_number(production)} {production_unit}"),
        ("Total cultivated area", f"{pdf.fmt_number(area)} ha"),
        ("Years with data", f"{points[0].year}–{points[-1].year} ({len(points)} years)"),
        ("Matching records (CSV export)", pdf.fmt_number(matching_records)),
    ]
    if first and last and first.year != last.year and first.aggregate_yield and last.aggregate_yield:
        change = (last.aggregate_yield / first.aggregate_yield - 1) * 100
        rows.append((
            f"Yield change {first.year}–{last.year}",
            f"{pdf.fmt_yield(first.aggregate_yield, nuts)} to {pdf.fmt_yield(last.aggregate_yield, nuts)} {yield_unit} "
            f"({pdf.fmt_percent(change, signed=True)})",
        ))
    if partial_records:
        rows.append((
            "Partial year",
            f"{', '.join(str(year) for year in _partial_years(points))} is a partial reporting year; its "
            f"{pdf.fmt_number(partial_records)} records are in the totals but not in the trend chart or year comparisons.",
        ))
    story.append(pdf.key_value_table(rows))
    note = "Aggregate yield is the sum of production divided by the sum of area."
    if matching_records != included_records:
        note += (
            " The totals cover coconut only, counted in nuts." if nuts else
            " The totals cover field crops in tonnes: coconut (nuts) and DES summary rows such as Total foodgrain "
            "are left out so nothing is counted twice or mixed across units. The CSV export lists every record."
        )
    story += [pdf.gap(1.5), pdf.paragraph(note, "small")]
    return story


def _chart_section(resolved: ResolvedFilters, points: List[AnnualTrendPoint]) -> list:
    complete = [point for point in points if not point.is_partial_year]
    if len(complete) < 2:
        return []
    production_unit, yield_unit = resolved.units
    excluded = _partial_years(points)
    note = (
        f"{', '.join(str(year) for year in excluded)} excluded: partial reporting year." if excluded else None
    )
    chart = pdf.trend_chart(
        [point.year for point in complete],
        [point.production for point in complete],
        [point.aggregate_yield for point in complete],
        production_unit,
        yield_unit,
        note,
    )
    return [pdf.section(
        pdf.heading("Annual trend"),
        pdf.paragraph(
            "Production is total volume; yield is efficiency per hectare. Both are aggregated across the "
            "selected records for each harvest year.", "small",
        ),
        pdf.gap(1.5),
        chart,
    )]


def _seasons_section(db: Session, resolved: ResolvedFilters) -> list:
    filters = resolved.raw
    if filters.season or resolved.is_coconut:
        return []
    seasons = analytics_service.get_seasons(
        db, crop_id=filters.crop_id, state_id=filters.state_id,
        start_year=filters.start_year, end_year=filters.end_year,
    )
    items = sorted(seasons.items, key=lambda item: item.total_production or 0, reverse=True)
    if not items:
        return []
    rows = [
        [item.season, pdf.fmt_compact(item.total_production), pdf.fmt_compact(item.total_area),
         pdf.fmt_yield(item.aggregate_yield), pdf.fmt_percent(item.production_share_pct), pdf.fmt_number(item.record_count)]
        for item in items
    ]
    widths = [38, 28, 28, 26, 26, 28]
    return [pdf.section(
        pdf.heading("Seasons"),
        pdf.data_table(
            ["Season", "Production (t)", "Area (ha)", "Yield (t/ha)", "Share of production", "Records"],
            rows, [w * mm for w in widths], numeric_columns=range(1, 6),
        ),
    )]


def _ranking_section(db: Session, resolved: ResolvedFilters) -> list:
    filters = resolved.raw
    if resolved.is_coconut:
        return [pdf.heading("Rankings"), pdf.paragraph(
            "State and district rankings cover field crops in tonnes only, so they are not shown for coconut.", "small",
        )]
    story: list = []
    widths = [8, 56, 28, 28, 22, 22]
    header = ["#", "", "Production (t)", "Area (ha)", "Yield (t/ha)", "Records"]
    if resolved.state is None:
        states = analytics_service.get_states(
            db, crop_id=filters.crop_id, season=filters.season,
            start_year=filters.start_year, end_year=filters.end_year,
        )
        rows = [
            [str(item.rank), item.state_name, pdf.fmt_compact(item.total_production), pdf.fmt_compact(item.total_area),
             pdf.fmt_yield(item.aggregate_yield), pdf.fmt_number(item.record_count)]
            for item in states.items[:TOP_LIMIT]
        ]
        title = f"Top {len(rows)} states by production"
        header[1] = "State"
    else:
        districts = analytics_service.get_districts(
            db, state_id=filters.state_id, crop_id=filters.crop_id, season=filters.season,
            start_year=filters.start_year, end_year=filters.end_year, page_size=TOP_LIMIT,
        )
        rows = [
            [str(item.rank), item.district_name.title() if item.district_name.isupper() else item.district_name,
             pdf.fmt_compact(item.total_production), pdf.fmt_compact(item.total_area),
             pdf.fmt_yield(item.aggregate_yield), pdf.fmt_number(item.record_count)]
            for item in districts.items
        ]
        title = f"Top {len(rows)} districts in {resolved.state.state_name} by production"
        header[1] = "District"
    if rows:
        story.append(pdf.section(
            pdf.heading(title),
            pdf.data_table(header, rows, [w * mm for w in widths], numeric_columns=(0, 2, 3, 4, 5)),
        ))

    crops_story = _top_crops(db, resolved)
    return story + crops_story


def _top_crops(db: Session, resolved: ResolvedFilters) -> list:
    filters = resolved.raw
    if resolved.crop is not None or filters.season or resolved.year_range:
        return []
    if resolved.state is None:
        items = analytics_service.get_crop_rankings(db, metric="production", limit=TOP_LIMIT).items
        scope = "India"
    else:
        items = analytics_service.get_state_detail(db, resolved.state.id, top_limit=TOP_LIMIT).top_crops
        scope = resolved.state.state_name
    rows = [
        [str(item.rank), item.crop_name, pdf.fmt_compact(item.total_production), pdf.fmt_compact(item.total_area),
         pdf.fmt_yield(item.aggregate_yield), pdf.fmt_number(item.observations)]
        for item in items
    ]
    if not rows:
        return []
    widths = [8, 56, 28, 28, 22, 22]
    return [pdf.section(
        pdf.heading(f"Top {len(rows)} crops in {scope} by production"),
        pdf.data_table(["#", "Crop", "Production (t)", "Area (ha)", "Yield (t/ha)", "Records"],
                       rows, [w * mm for w in widths], numeric_columns=(0, 2, 3, 4, 5)),
        pdf.gap(1),
        pdf.paragraph("Field crops only; DES summary rows (Total foodgrain, Pulses total, Oilseeds total) excluded.",
                      "small"),
    )]


def _state_sensitivity(db: Session, resolved: ResolvedFilters) -> Optional[StateSensitivityItem]:
    if resolved.crop is None or resolved.crop.is_aggregate or resolved.is_coconut:
        return None
    correlations = analytics_service.get_rainfall_correlations(db, scope="state", crop_id=resolved.crop.id)
    return next((item for item in correlations.state or [] if item.state_id == resolved.state.id), None)


def _rainfall_section(db: Session, resolved: ResolvedFilters, data_years: Optional[Tuple[int, int]]) -> list:
    if resolved.state is None:
        return []
    years = resolved.year_range or data_years
    rainfall = analytics_service.get_rainfall_trends(
        db, state_id=resolved.state.id,
        start_year=years[0] if years else None, end_year=years[1] if years else None,
    )
    summary = rainfall.summary
    title = pdf.heading(f"Rainfall profile: {resolved.state.state_name}")
    if summary.total_years == 0:
        story: list = [title, pdf.paragraph("No IMD rainfall is mapped to this state for the selected years.", "small")]
    else:
        driest, wettest = summary.driest_year, summary.wettest_year
        story = [pdf.section(title, pdf.key_value_table([
            ("Period", f"{summary.time_period.replace(' - ', '–')} ({summary.total_years} years)"),
            ("Mean annual rainfall", f"{pdf.fmt_number(summary.mean_annual_rainfall_mm)} mm "
                                     f"(standard deviation {pdf.fmt_number(summary.std_annual_rainfall_mm)} mm)"),
            ("Monsoon share (June–September)", pdf.fmt_percent(summary.mean_monsoon_share_pct)),
            ("Driest year", f"{driest.year}: {pdf.fmt_number(driest.rainfall_mm)} mm "
                            f"({pdf.fmt_percent(driest.deviation_pct, signed=True)} vs period mean)"),
            ("Wettest year", f"{wettest.year}: {pdf.fmt_number(wettest.rainfall_mm)} mm "
                             f"({pdf.fmt_percent(wettest.deviation_pct, signed=True)} vs period mean)"),
            ("Deficit / excess years", f"{summary.drought_years_count} / {summary.excess_years_count}"),
        ]))]

    sensitivity = _state_sensitivity(db, resolved)
    if sensitivity is not None:
        story.append(pdf.subheading("Rainfall and yield association"))
        story.append(pdf.paragraph(
            f"{pdf.escape(resolved.crop.crop_name)} in {pdf.escape(resolved.state.state_name)}, Kharif and Autumn "
            f"seasons, {sensitivity.years_analyzed} complete years: Pearson r = {sensitivity.yield_pearson_r:+.2f}, "
            f"Spearman rho = {sensitivity.yield_spearman_rho:+.2f} (p = {sensitivity.p_value:.3g}) between state "
            f"aggregate yield and June–September rainfall.",
        ))
    story.append(pdf.subheading("Read rainfall associations with care"))
    story.append(pdf.bullets(analytics_service.CORRELATION_CAVEATS, "small"))
    story.append(pdf.gap(1))
    story.append(pdf.paragraph(pdf.escape(analytics_service.RAINFALL_MAPPING_NOTE), "small"))
    return story


def _method_section(partial_year_note: str) -> list:
    methodology = analytics_service.METHODOLOGY
    notes = [
        "Yield = production ÷ cultivated area, computed only where area is greater than zero. Aggregate yield is "
        "the sum of production divided by the sum of area, never an average of record yields.",
        "Units: production in tonnes (t), area in hectares (ha), yield in tonnes per hectare (t/ha). Coconut is "
        "counted in nuts and nuts/ha and is never added to tonnes.",
        "Cotton (lint) is published by DES in bales of 170 kg and jute, mesta and sannhamp in bales of 180 kg; "
        "preprocessing converts them to tonnes. The CSV keeps the published unit in source_production_unit.",
        methodology.aggregate_crop_exclusion,
        partial_year_note,
        "These are historical statistics. They describe what was recorded, not forecasts or farm advice.",
    ]
    return [pdf.section(pdf.heading("Method notes"), pdf.bullets(notes, "small"))]


def _source_section(resolved: ResolvedFilters) -> list:
    filters_text = " · ".join(f"{label}: {value}" for label, value in resolved.labels)
    return [
        pdf.heading("Filters and data"),
        pdf.key_value_table([("Filters", filters_text)] + [
            ("Crop statistics", "Directorate of Economics and Statistics (DES), Ministry of Agriculture & Farmers "
                                "Welfare, via data.gov.in: district-level area and production, 1997–2015 "
                                "(2015 is a partial reporting year)."),
            ("Rainfall", "India Meteorological Department (IMD), subdivision rainfall 1901–2015, mapped to states."),
        ]),
    ]


def build_summary_pdf(db: Session, filters: ReportFilters) -> bytes:
    resolved = _resolve(db, filters)
    points, partial_year_note = _trend_points(db, resolved)
    matching_records = validate_records_query(db, filters, "year", "desc")
    data_years = (points[0].year, points[-1].year) if points else None
    generated = pdf.generated_at()

    story: list = [
        pdf.paragraph("Agricultural summary report", "title"),
        pdf.paragraph(pdf.escape(_scope_title(resolved)), "subtitle"),
    ]
    story += _source_section(resolved)
    if not points:
        story.append(pdf.heading("Summary"))
        story.append(pdf.paragraph(
            "No records match these filters. The crop may not be grown in this state or season, or the years "
            "fall outside 1997–2015.",
        ))
    else:
        story += _summary_section(resolved, points, matching_records)
        story += _chart_section(resolved, points)
        story += _seasons_section(db, resolved)
        story += _ranking_section(db, resolved)
    story += _rainfall_section(db, resolved, data_years)
    story += _method_section(partial_year_note)

    return pdf.build_pdf(
        story,
        title=f"KrishiInsights summary report: {_scope_title(resolved)}",
        generated=generated,
        source_line=SOURCE_LINE,
    )

