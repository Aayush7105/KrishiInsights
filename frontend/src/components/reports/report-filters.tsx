import type { MetadataFiltersResponse } from "@/lib/api";
import { cropOptions, seasonOptions, stateOptions, yearOptions } from "@/lib/filter-options";
import { ClearFiltersButton, FilterBar, FilterCombobox, FilterSelect } from "@/components/shared/filters";
import { REPORT_FILTER_PARAMS } from "./options";

type ReportFiltersProps = {
  filters: MetadataFiltersResponse;
  partialYears: number[];
  startYear?: number;
  endYear?: number;
};

export function ReportFilters({ filters, partialYears, startYear, endYear }: ReportFiltersProps) {
  const years = filters.years.values ?? [];

  return (
    <FilterBar>
      <FilterCombobox
        param="state_id"
        label="State"
        allLabel="All states"
        searchPlaceholder="Search states…"
        options={stateOptions(filters.states)}
        className="col-span-2 sm:w-48"
      />
      <FilterCombobox
        param="crop_id"
        label="Crop"
        allLabel="All crops"
        searchPlaceholder="Search crops…"
        options={cropOptions(filters.crops)}
        className="col-span-2 sm:w-48"
      />
      <FilterSelect
        param="season"
        label="Season"
        allLabel="All seasons"
        options={seasonOptions(filters.seasons)}
        className="col-span-2 sm:w-40"
      />
      <FilterSelect
        param="start_year"
        label="From year"
        allLabel="Any"
        options={yearOptions(
          years.filter((year) => endYear === undefined || year <= endYear || year === startYear),
          partialYears,
        )}
        className="sm:w-36"
      />
      <FilterSelect
        param="end_year"
        label="To year"
        allLabel="Any"
        options={yearOptions(
          years.filter((year) => startYear === undefined || year >= startYear || year === endYear),
          partialYears,
        )}
        className="sm:w-36"
      />
      <ClearFiltersButton params={[...REPORT_FILTER_PARAMS]} className="col-span-2 sm:col-span-1" />
    </FilterBar>
  );
}
