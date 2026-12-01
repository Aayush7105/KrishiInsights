import type { AnnualTrendPoint } from "@/lib/api";
import { isCoconut } from "@/lib/format";
import { yearRange } from "@/lib/years";
import type { ReportQuery } from "./options";

export type ReportScope = {
  query: ReportQuery;
  stateName?: string;
  cropName?: string;
  cropIsAggregate: boolean;
  points: AnnualTrendPoint[];
  yearBounds: { min: number; max: number };
};

export type ContentItem = { title: string; detail: string };

export function scopeLabel({ query, stateName, cropName, yearBounds }: ReportScope) {
  return [
    cropName ?? "All crops",
    stateName ?? "India",
    query.season,
    query.start_year || query.end_year ? yearRange(query.start_year ?? yearBounds.min, query.end_year ?? yearBounds.max) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function summaryContents(scope: ReportScope): ContentItem[] {
  const { query, stateName, cropName, cropIsAggregate, points } = scope;
  const coconut = isCoconut(cropName);
  const units = coconut ? "nuts, ha and nuts/ha" : "t, ha and t/ha";
  const complete = points.filter((point) => !point.is_partial_year);
  const partial = points.filter((point) => point.is_partial_year).map((point) => point.year);
  const hasYearFilter = query.start_year !== undefined || query.end_year !== undefined;

  const items: ContentItem[] = [
    {
      title: "Filters and data sources",
      detail: `${scopeLabel(scope)}. DES crop statistics (data.gov.in) and IMD rainfall, with coverage notes.`,
    },
    {
      title: "Summary",
      detail: `Total production, cultivated area and aggregate yield in ${units}, records counted and the yield change between the first and last complete years.`,
    },
  ];

  if (coconut || complete.length >= 2) {
    const span = complete.length ? yearRange(complete[0].year, complete[complete.length - 1].year) : "all years";
    items.push({
      title: "Annual trend chart",
      detail: `Production and aggregate yield per year, ${span}.${partial.length ? ` ${partial.join(", ")} left out as a partial reporting year.` : ""}`,
    });
  }
  if (!query.season && !coconut) {
    items.push({ title: "Seasons table", detail: "Production, area, yield and share of production for each season." });
  }
  if (coconut) {
    items.push({ title: "Rankings", detail: "Not included: state and district rankings cover field crops in tonnes only." });
  } else {
    items.push({
      title: stateName ? `Top 10 districts in ${stateName}` : "Top 10 states",
      detail: "Ranked by production, with area, yield and record counts.",
    });
  }
  if (!cropName && !query.season && !hasYearFilter) {
    items.push({
      title: `Top 10 crops in ${stateName ?? "India"}`,
      detail: "Field crops by production; DES summary rows such as Total foodgrain left out.",
    });
  }
  if (stateName) {
    const association = cropName && !cropIsAggregate && !coconut;
    items.push({
      title: `Rainfall profile for ${stateName}`,
      detail: `Mean annual rainfall, monsoon share, driest and wettest years${association ? `, the ${cropName} yield–monsoon rainfall correlation` : ""}, and why correlation is not causation.`,
    });
  }
  items.push({
    title: "Method notes",
    detail: "Yield definition, units, bale-to-tonne conversion, summary-row exclusion and partial-year handling.",
  });
  return items;
}

export function summaryTotals(points: AnnualTrendPoint[]) {
  let production = 0;
  let area = 0;
  let records = 0;
  for (const point of points) {
    production += point.production ?? 0;
    area += point.area ?? 0;
    records += point.record_count;
  }
  return {
    production: points.length ? production : null,
    area: points.length ? area : null,
    yield: area > 0 ? production / area : null,
    records,
  };
}
