"""ReportLab building blocks shared by the downloadable PDF reports."""

import io
import math
from datetime import datetime
from typing import Iterable, List, Optional, Sequence, Tuple
from zoneinfo import ZoneInfo

from matplotlib.figure import Figure
from matplotlib.ticker import FuncFormatter, MaxNLocator
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.platypus import (
    Flowable,
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

IST = ZoneInfo("Asia/Kolkata")
PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN_X = 18 * mm
MARGIN_TOP = 18 * mm
MARGIN_BOTTOM = 22 * mm
CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN_X

INK = colors.HexColor("#171717")
MUTED = colors.HexColor("#737373")
RULE = colors.HexColor("#e5e5e5")
HEADER_FILL = colors.HexColor("#f5f5f5")
CHART_PRIMARY = "#2f9e6a"
CHART_SECONDARY = "#a3a3a3"
CHART_GRID = "#e5e5e5"
CHART_MUTED = "#737373"

EMPTY = "—"
CHART_HEIGHT_IN = 3.7

STYLES = {
    "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=18, leading=22, textColor=INK, spaceAfter=2),
    "subtitle": ParagraphStyle("subtitle", fontName="Helvetica", fontSize=10.5, leading=14, textColor=MUTED, spaceAfter=10),
    "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=INK, spaceBefore=12, spaceAfter=5),
    "h3": ParagraphStyle("h3", fontName="Helvetica-Bold", fontSize=9.5, leading=12, textColor=INK, spaceBefore=6, spaceAfter=3),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=9, leading=12.5, textColor=INK, alignment=TA_LEFT),
    "small": ParagraphStyle("small", fontName="Helvetica", fontSize=7.5, leading=10, textColor=MUTED),
    "cell": ParagraphStyle("cell", fontName="Helvetica", fontSize=8.5, leading=10.5, textColor=INK),
    "cell_head": ParagraphStyle("cell_head", fontName="Helvetica-Bold", fontSize=8, leading=10, textColor=INK),
}
STYLES["cell_head_right"] = ParagraphStyle("cell_head_right", parent=STYLES["cell_head"], alignment=TA_RIGHT)


def generated_at() -> datetime:
    return datetime.now(IST)


def format_timestamp(moment: datetime) -> str:
    return moment.strftime("%d %b %Y, %H:%M IST")


def _is_number(value: Optional[float]) -> bool:
    return value is not None and isinstance(value, (int, float)) and math.isfinite(value)


def _group_indian(integer_text: str) -> str:
    if len(integer_text) <= 3:
        return integer_text
    head, tail = integer_text[:-3], integer_text[-3:]
    pairs = []
    while len(head) > 2:
        pairs.insert(0, head[-2:])
        head = head[:-2]
    if head:
        pairs.insert(0, head)
    return ",".join(pairs + [tail])


def fmt_number(value: Optional[float], decimals: int = 0) -> str:
    if not _is_number(value):
        return EMPTY
    sign = "-" if value < 0 else ""
    text = f"{abs(value):.{decimals}f}"
    integer, _, fraction = text.partition(".")
    grouped = _group_indian(integer)
    return f"{sign}{grouped}.{fraction}" if fraction else f"{sign}{grouped}"


def _compact(value: float, fixed: bool) -> str:
    magnitude = abs(value)
    if magnitude >= 1e7:
        scaled, suffix = value / 1e7, " Cr"
    elif magnitude >= 1e5:
        scaled, suffix = value / 1e5, " L"
    else:
        scaled, suffix = value, ""
    if scaled == 0 or abs(scaled) >= 100:
        return f"{fmt_number(scaled)}{suffix}"
    digits = 3 - 1 - int(math.floor(math.log10(abs(scaled))))
    text = f"{scaled:.{max(digits, 0)}f}"
    if not (fixed and suffix) and "." in text:
        text = text.rstrip("0").rstrip(".")
    return f"{text}{suffix}"


def fmt_compact(value: Optional[float]) -> str:
    return _compact(value, True) if _is_number(value) else EMPTY


def fmt_yield(value: Optional[float], nuts: bool = False) -> str:
    return fmt_number(value, 0 if nuts else 2)


def fmt_percent(value: Optional[float], decimals: int = 1, signed: bool = False) -> str:
    if not _is_number(value):
        return EMPTY
    return f"{value:+.{decimals}f}%" if signed else f"{value:.{decimals}f}%"


def escape(text: object) -> str:
    return str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def heading(text: str) -> Paragraph:
    return Paragraph(escape(text), STYLES["h2"])


def subheading(text: str) -> Paragraph:
    return Paragraph(escape(text), STYLES["h3"])


def paragraph(text: str, style: str = "body") -> Paragraph:
    return Paragraph(text, STYLES[style])


def bullets(items: Iterable[str], style: str = "body") -> ListFlowable:
    return ListFlowable(
        [ListItem(Paragraph(escape(item), STYLES[style]), leftIndent=10, value="•") for item in items],
        bulletType="bullet",
        start="•",
        leftIndent=10,
        bulletFontSize=7,
        bulletColor=MUTED,
        spaceBefore=2,
    )


def data_table(
    header: Sequence[str],
    rows: Sequence[Sequence[str]],
    widths: Sequence[float],
    numeric_columns: Iterable[int] = (),
) -> Table:
    numeric = set(numeric_columns)
    body = [[Paragraph(escape(cell), STYLES["cell_head_right" if index in numeric else "cell_head"])
             for index, cell in enumerate(header)]]
    for row in rows:
        body.append([escape(cell) if index in numeric else Paragraph(escape(cell), STYLES["cell"])
                     for index, cell in enumerate(row)])
    table = Table(body, colWidths=list(widths), repeatRows=1, hAlign="LEFT")
    commands = [
        ("FONT", (0, 0), (-1, 0), "Helvetica-Bold", 8),
        ("FONT", (0, 1), (-1, -1), "Helvetica", 8.5),
        ("TEXTCOLOR", (0, 0), (-1, -1), INK),
        ("BACKGROUND", (0, 0), (-1, 0), HEADER_FILL),
        ("LINEBELOW", (0, 0), (-1, 0), 0.6, MUTED),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, RULE),
        ("VALIGN", (0, 0), (-1, 0), "BOTTOM"),
        ("VALIGN", (0, 1), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ]
    for column in numeric:
        commands.append(("ALIGN", (column, 0), (column, -1), "RIGHT"))
    table.setStyle(TableStyle(commands))
    return table


def key_value_table(pairs: Sequence[Tuple[str, str]], label_width: float = 48 * mm) -> Table:
    rows = [[Paragraph(escape(label), STYLES["small"]), Paragraph(escape(value), STYLES["cell"])] for label, value in pairs]
    table = Table(rows, colWidths=[label_width, CONTENT_WIDTH - label_width], hAlign="LEFT")
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
    ]))
    return table


def stat_tiles(tiles: Sequence[Tuple[str, str, str]]) -> Table:
    """A row of label / value / unit tiles, the PDF counterpart of the app's KPI cards."""
    cells = []
    for label, value, unit in tiles:
        cells.append([
            Paragraph(escape(label), STYLES["small"]),
            Paragraph(
                f'<font name="Helvetica-Bold" size="14">{escape(value)}</font>'
                + (f' <font size="8" color="#737373">{escape(unit)}</font>' if unit else ""),
                ParagraphStyle("tile", parent=STYLES["body"], leading=18),
            ),
        ])
    width = CONTENT_WIDTH / len(tiles)
    table = Table([cells], colWidths=[width] * len(tiles), hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, RULE),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, RULE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
    ]))
    return table


def _axis_formatter(value: float, _position: int) -> str:
    return _compact(value, False) if value else "0"


def trend_chart(
    years: List[int],
    production: List[Optional[float]],
    yields: List[Optional[float]],
    production_unit: str,
    yield_unit: str,
    excluded_note: Optional[str] = None,
) -> Image:
    """Two stacked panels: production (volume) and aggregate yield (efficiency) per year."""
    figure = Figure(figsize=(7.0, CHART_HEIGHT_IN), dpi=200)
    top, bottom = figure.subplots(2, 1, sharex=True)
    series = [
        (top, production, f"Production ({production_unit})", CHART_PRIMARY),
        (bottom, yields, f"Aggregate yield ({yield_unit})", CHART_PRIMARY),
    ]
    for axis, values, label, colour in series:
        points = [(year, value) for year, value in zip(years, values) if value is not None]
        if points:
            axis.plot([p[0] for p in points], [p[1] for p in points], color=colour, linewidth=1.6,
                      marker="o", markersize=2.6)
        axis.set_title(label, loc="left", fontsize=8.5, color="#171717", pad=4)
        axis.yaxis.set_major_formatter(FuncFormatter(_axis_formatter))
        axis.yaxis.set_major_locator(MaxNLocator(4))
        axis.grid(axis="y", color=CHART_GRID, linewidth=0.6)
        axis.set_axisbelow(True)
        for side in ("top", "right", "left"):
            axis.spines[side].set_visible(False)
        axis.spines["bottom"].set_color(CHART_SECONDARY)
        axis.tick_params(colors=CHART_MUTED, length=0, labelsize=7.5)
        axis.set_ylim(bottom=0)
    bottom.xaxis.set_major_locator(MaxNLocator(integer=True, nbins=10))
    if excluded_note:
        figure.text(0.01, 0.005, excluded_note, fontsize=6.8, color=CHART_MUTED, ha="left", va="bottom")
    figure.tight_layout(rect=(0, 0.03 if excluded_note else 0, 1, 1), h_pad=1.2)

    buffer = io.BytesIO()
    figure.savefig(buffer, format="png", dpi=200, facecolor="white")
    buffer.seek(0)
    width = CONTENT_WIDTH
    return Image(buffer, width=width, height=width * CHART_HEIGHT_IN / 7.0)


def _footer_canvas(footer_left: str, source_line: str):
    class FooterCanvas(rl_canvas.Canvas):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self._saved_pages: List[dict] = []

        def showPage(self):
            self._saved_pages.append(dict(self.__dict__))
            self._startPage()

        def save(self):
            total = len(self._saved_pages)
            for state in self._saved_pages:
                self.__dict__.update(state)
                self._draw_footer(total)
                super().showPage()
            super().save()

        def _draw_footer(self, total: int) -> None:
            self.saveState()
            self.setStrokeColor(RULE)
            self.setLineWidth(0.5)
            self.line(MARGIN_X, 15 * mm, PAGE_WIDTH - MARGIN_X, 15 * mm)
            self.setFillColor(MUTED)
            self.setFont("Helvetica", 7.5)
            self.drawString(MARGIN_X, 11 * mm, footer_left)
            self.drawRightString(PAGE_WIDTH - MARGIN_X, 11 * mm, f"Page {self._pageNumber} of {total}")
            self.setFont("Helvetica", 6.8)
            self.drawString(MARGIN_X, 7.5 * mm, source_line)
            self.restoreState()

    return FooterCanvas


def build_pdf(story: List[Flowable], *, title: str, generated: datetime, source_line: str) -> bytes:
    buffer = io.BytesIO()
    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
        title=title,
        author="KrishiInsights",
        subject=title,
    )
    footer = f"KrishiInsights · generated {format_timestamp(generated)}"
    document.build(story, canvasmaker=_footer_canvas(footer, source_line))
    return buffer.getvalue()


def section(*flowables: Flowable) -> KeepTogether:
    return KeepTogether(list(flowables))


def gap(height_mm: float = 3) -> Spacer:
    return Spacer(1, height_mm * mm)
