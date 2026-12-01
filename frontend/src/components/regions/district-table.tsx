import type { DistrictListResponse } from "@/lib/api/types";
import { formatNumber, formatYieldValue, titleCase } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QueryPagination } from "@/components/shared/query-pagination";
import { SortableHead, type SortOrder } from "@/components/shared/sortable-head";
import { DEFAULT_SORT, type DistrictSort } from "./options";

type DistrictTableProps = {
  districts: DistrictListResponse;
  sortBy: DistrictSort;
  sortOrder: SortOrder;
};

export function DistrictTable({ districts, sortBy, sortOrder }: DistrictTableProps) {
  const sortProps = { sortBy, sortOrder, defaultSort: DEFAULT_SORT, align: "right" } as const;
  const { page, total_pages } = districts.pagination;

  return (
    <div className="flex flex-col gap-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-right">#</TableHead>
            <TableHead>District</TableHead>
            <SortableHead column="production" {...sortProps}>
              Production (t)
            </SortableHead>
            <SortableHead column="area" {...sortProps}>
              Area (ha)
            </SortableHead>
            <SortableHead column="yield" {...sortProps}>
              Yield (t/ha)
            </SortableHead>
            <SortableHead column="crop_count" {...sortProps}>
              Crops
            </SortableHead>
            <SortableHead column="record_count" {...sortProps}>
              Records
            </SortableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {districts.items.map((district) => (
            <TableRow key={district.district_id}>
              <TableCell className="text-right text-muted-foreground tabular-nums">{district.rank}</TableCell>
              <TableCell>
                <div className="font-medium">{titleCase(district.district_name)}</div>
                <div className="text-xs text-muted-foreground">{district.state_name}</div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatNumber(district.total_production)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatNumber(district.total_area)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatYieldValue(district.aggregate_yield)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatNumber(district.crop_count)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatNumber(district.record_count)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {total_pages > 1 && <QueryPagination page={page} totalPages={total_pages} />}
    </div>
  );
}
