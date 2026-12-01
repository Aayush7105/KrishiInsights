import type { MetadataFiltersResponse } from "@/lib/api";
import { cropOptions, districtOptions, seasonOptions, stateOptions, yearOptions } from "@/lib/filter-options";
import { FilterBar, FilterCombobox, FilterSelect } from "@/components/shared/filters";

type ExplorerFiltersProps = {
  filters: MetadataFiltersResponse;
  partialYears: number[];
  stateId?: number;
  startYear?: number;
  endYear?: number;
  defaultEndYear?: number;
};

export function ExplorerFilters({ filters, partialYears, stateId, startYear, endYear, defaultEndYear }: ExplorerFiltersProps) {
  const years = filters.years.values ?? [];
  const hasState = stateId !== undefined;

  return (
    <FilterBar>
      <FilterCombobox
        param="state_id"
        label="State"
        allLabel="All states"
        searchPlaceholder="Search states…"
        options={stateOptions(filters.states)}
        resets={["district_id"]}
        className="col-span-2 sm:w-44"
      />
      <FilterCombobox
        param="district_id"
        label="District"
        allLabel={hasState ? "All districts" : undefined}
        placeholder="Select a state first"
        searchPlaceholder="Search districts…"
        options={districtOptions(filters.districts, stateId)}
        disabled={!hasState}
        className="col-span-2 sm:w-44"
      />
      <FilterCombobox
        param="crop_id"
        label="Crop"
        allLabel="All crops"
        searchPlaceholder="Search crops…"
        options={cropOptions(filters.crops)}
        className="col-span-2 sm:w-44"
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
        defaultValue={defaultEndYear === undefined ? undefined : String(defaultEndYear)}
        allLabel={defaultEndYear === undefined ? "Any" : undefined}
        options={yearOptions(
          years.filter((year) => startYear === undefined || year >= startYear || year === endYear),
          partialYears,
        )}
        className="sm:w-36"
      />
    </FilterBar>
  );
}
