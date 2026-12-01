"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { formatNumber } from "@/lib/format";
import { useQueryParams } from "@/hooks/use-query-params";
import { Badge } from "@/components/ui/badge";
import { ClearFiltersButton } from "@/components/shared/filters";
import { FILTER_PARAMS } from "./options";

export type ActiveFilter = {
  params: string[];
  label: string;
};

type ActiveFiltersProps = {
  filters: ActiveFilter[];
  totalRecords?: number;
  defaultScope: string;
};

export function ActiveFilters({ filters, totalRecords, defaultScope }: ActiveFiltersProps) {
  const { setParams } = useQueryParams();
  const remove = (params: string[]) => setParams(Object.fromEntries(params.map((key) => [key, null])));

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p className="tabular-nums">
        <span className="font-medium">
          {totalRecords === undefined
            ? "No results"
            : `${formatNumber(totalRecords)} ${totalRecords === 1 ? "record" : "records"} match`}
        </span>
        {filters.length === 0 && <span className="text-muted-foreground"> · {defaultScope}</span>}
      </p>
      {filters.map((filter) => (
          <Badge key={filter.params[0]} variant="secondary" className="h-6 pr-1">
            {filter.label}
            <button
              type="button"
              onClick={() => remove(filter.params)}
              aria-label={`Remove ${filter.label}`}
              className="rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-3" />
            </button>
          </Badge>
        ))}
      <ClearFiltersButton params={[...FILTER_PARAMS]} size="sm" className="ml-auto" />
    </div>
  );
}
