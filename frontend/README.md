# KrishiInsights frontend

Next.js 16 (App Router) + React 19 + Tailwind CSS 4 + shadcn/ui (radix-nova, neutral) + Recharts via shadcn `chart`.

## Run

```bash
# backend must be running on http://localhost:8000 (see ../docs/API_DOCUMENTATION.md)
npm install
npm run dev          # http://localhost:3000
npm run gen:api      # regenerate src/lib/api/schema.d.ts from the live OpenAPI schema
npm run typecheck    # next typegen && tsc --noEmit
npm run lint
npm run build
```

`API_URL` overrides the backend base URL (default `http://localhost:8000`). Responses are cached for an hour
(`fetch` with `next.revalidate`); only 200 responses are cached.

## Layout

```
src/app/(app)/            shell (sidebar + header), loading.tsx, error.tsx, one folder per page
src/components/ui/        shadcn components (generated; don't edit by hand)
src/components/layout/    app sidebar, site header, theme toggle, nav config
src/components/shared/    PageHeader, SectionHeading, KpiCard, ChartCard/CardLink, EmptyState, ErrorState, SourceNote,
                          filters, MetricToggle, SortableHead, TooltipRow/TooltipPanel, CategoryTick, pagination
src/lib/api/              generated schema, typed fetch client, one function per endpoint
src/lib/format.ts         en-IN number formatting and unit helpers
src/lib/measures.ts       production / area / yield labels, units and formatters
src/lib/filter-options.ts state, district, crop, season and year options for the filters
src/lib/years.ts          year-range helpers
src/lib/search-params.ts  searchParams parsing and query-string output
```

## How a page is built

1. The page is an async **server component**. It awaits `searchParams`, parses them with
   `getInt` / `getString` / `getEnum`, and calls the API functions from `@/lib/api` (in parallel with `Promise.all`).
2. Filters live in the **URL**. URL keys use the backend's parameter names (`state_id`, `crop_id`, `season`,
   `start_year`, `end_year`, `page`, `sort_by`…), so parsed values pass straight to the API.
   `FilterSelect` / `FilterCombobox` / `ClearFiltersButton` update the URL with `router.replace` and reset `page`.
3. Charts are small **client components** next to the page (`"use client"`), built with shadcn `ChartContainer`.
   They receive plain data as props; import API types with `import type`.
4. API errors throw `ApiError` and land in `(app)/error.tsx`; slow requests show `(app)/loading.tsx`.

```tsx
export default async function CropsPage({ searchParams }: PageProps<"/crops">) {
  const params = await searchParams;
  const cropId = getInt(params, "crop_id", { min: 1 }) ?? 96;
  const [filters, crop] = await Promise.all([getFilters(), getCropPerformance(cropId)]);
  return (
    <>
      <PageHeader title="Crop Analysis" actions={<ClearFiltersButton />} />
      <FilterCombobox param="crop_id" label="Crop" options={filters.crops.map((c) => ({ value: String(c.id), label: c.name, group: c.category ?? undefined }))} />
      <ChartCard title="Annual production" footer={<SourceNote>{SOURCES.des}</SourceNote>}>
        <ProductionChart points={crop.annual_trend} />
      </ChartCard>
    </>
  );
}
```

Units are always shown: production in t (coconut: nuts), area in ha, yield in t/ha (coconut: nuts/ha), rainfall in mm.
Use the helpers in `src/lib/format.ts`; numbers in KPI cards and tables use `tabular-nums`.

## Conventions

- Icons: Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`), `<HugeiconsIcon icon={XIcon} strokeWidth={2} />`.
  `components.json` sets `iconLibrary: "hugeicons"`, so `shadcn add` generates Hugeicons too.
- Chart colours: use the role tokens `var(--chart-primary)` (single series, highlighted bar, first of a pair),
  `var(--chart-secondary)` (second series, the rest when one bar is highlighted, negative values) and
  `var(--chart-tertiary)`. They map onto `--chart-1..5` per theme in `globals.css`, so a palette change is one edit there.
  Multi-line charts add dash patterns so series stay apart in greyscale.
- Charts don't animate (`isAnimationActive={false}` on every series).
- Large numbers use `formatCompact` (3 significant figures, "9.00 Cr", "12.3 L"); axis ticks use `formatCompactTick`.
- Tables keep every column and scroll horizontally on small screens.
- Filters sit in `FilterBar` (two columns on mobile, one wrapping row from `sm`); toggles that change the data shown use `MetricToggle`,
  which keeps the choice in the URL.
