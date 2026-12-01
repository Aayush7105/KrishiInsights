"use client";

import Link from "next/link";
import type { StateRankingItem } from "@/lib/api/types";
import { formatNumber, formatYieldValue } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableHead, type SortOrder } from "@/components/shared/sortable-head";
import { DEFAULT_SORT, type StateSort } from "./options";
import { useStateHref } from "./use-state-href";

type LeaderboardTableProps = {
  items: StateRankingItem[];
  sortBy: StateSort;
  sortOrder: SortOrder;
};

export function LeaderboardTable({ items, sortBy, sortOrder }: LeaderboardTableProps) {
  const stateHref = useStateHref();
  const sortProps = { sortBy, sortOrder, defaultSort: DEFAULT_SORT, align: "right" } as const;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-right">#</TableHead>
          <TableHead>State / UT</TableHead>
          <SortableHead column="production" {...sortProps}>
            Production (t)
          </SortableHead>
          <SortableHead column="area" {...sortProps}>
            Area (ha)
          </SortableHead>
          <SortableHead column="yield" {...sortProps}>
            Yield (t/ha)
          </SortableHead>
          <SortableHead column="diversity" {...sortProps}>
            Crops
          </SortableHead>
          <TableHead className="text-right">Districts</TableHead>
          <TableHead className="text-right">Records</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.state_id}>
            <TableCell className="text-right text-muted-foreground tabular-nums">{item.rank}</TableCell>
            <TableCell className="font-medium">
              <Link href={stateHref(item.state_id)} className="underline-offset-4 hover:underline">
                {item.state_name}
              </Link>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(item.total_production)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(item.total_area)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatYieldValue(item.aggregate_yield)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(item.crop_diversity_count)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(item.districts_count)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(item.record_count)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
