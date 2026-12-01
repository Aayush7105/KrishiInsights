import type { MetadataFiltersResponse } from "@/lib/api/types";
import { stateOptions, yearOptions } from "@/lib/filter-options";
import { ClearFiltersButton, FilterBar, FilterCombobox, FilterSelect } from "@/components/shared/filters";

type RainfallFiltersProps = {
  filters: MetadataFiltersResponse | null;
  startYear?: number;
  endYear?: number;
};

export function RainfallFilters({ filters, startYear, endYear }: RainfallFiltersProps) {
  const years = filters?.rainfall_years.values ?? [];

  return (
    <FilterBar>
      <FilterCombobox
        param="state_id"
        label="Scope"
        options={stateOptions(filters?.states ?? [])}
        allLabel="All India (state average)"
        searchPlaceholder="Search states…"
        className="col-span-2 sm:w-64"
      />
      <FilterSelect
        param="start_year"
        label="From year"
        allLabel={years.length ? `${years[0]} (earliest)` : "Earliest"}
        options={yearOptions(years.filter((year) => endYear === undefined || year <= endYear))}
        className="sm:w-36"
      />
      <FilterSelect
        param="end_year"
        label="To year"
        allLabel={years.length ? `${years[years.length - 1]} (latest)` : "Latest"}
        options={yearOptions(years.filter((year) => startYear === undefined || year >= startYear))}
        className="sm:w-36"
      />
      <ClearFiltersButton params={["state_id", "start_year", "end_year"]} className="col-span-2 justify-self-start" />
    </FilterBar>
  );
}
