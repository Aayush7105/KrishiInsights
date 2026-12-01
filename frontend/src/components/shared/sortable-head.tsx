"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown02Icon, ArrowUp02Icon, ArrowUpDownIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { useQueryParams } from "@/hooks/use-query-params";
import { Button } from "@/components/ui/button";
import { TableHead } from "@/components/ui/table";

export type SortOrder = "asc" | "desc";

type SortableHeadProps = {
  column: string;
  sortBy: string;
  sortOrder: string;
  defaultSort: { by: string; order: SortOrder };
  firstOrder?: SortOrder;
  align?: "left" | "right";
  children: React.ReactNode;
};

export function SortableHead({
  column,
  sortBy,
  sortOrder,
  defaultSort,
  firstOrder = "desc",
  align = "left",
  children,
}: SortableHeadProps) {
  const { setParams, isPending } = useQueryParams();
  const active = sortBy === column;
  const nextOrder: SortOrder = active ? (sortOrder === "asc" ? "desc" : "asc") : firstOrder;
  const icon = !active ? ArrowUpDownIcon : sortOrder === "asc" ? ArrowUp02Icon : ArrowDown02Icon;
  const indicator = <HugeiconsIcon icon={icon} strokeWidth={2} className={cn("size-3.5", !active && "opacity-40")} />;

  const sort = () =>
    setParams({
      sort_by: column === defaultSort.by ? null : column,
      sort_order: nextOrder === defaultSort.order ? null : nextOrder,
    });

  return (
    <TableHead
      aria-sort={active ? (sortOrder === "asc" ? "ascending" : "descending") : undefined}
      className={cn(align === "right" && "text-right")}
    >
      <Button
        variant="ghost"
        size="sm"
        aria-busy={isPending}
        onClick={sort}
        className={cn("font-medium", align === "right" ? "-mr-2" : "-ml-2")}
      >
        {align === "right" && indicator}
        {children}
        {align === "left" && indicator}
      </Button>
    </TableHead>
  );
}
