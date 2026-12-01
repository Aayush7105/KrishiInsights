"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { toQueryString } from "@/lib/search-params";
import { Button } from "@/components/ui/button";

type QueryPaginationProps = React.ComponentProps<"nav"> & {
  page: number;
  totalPages: number;
  totalRecords?: number;
};

export function QueryPagination({ page, totalPages, totalRecords, className, ...props }: QueryPaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const hrefFor = (target: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (target <= 1) next.delete("page");
    else next.set("page", String(target));
    const query = toQueryString(next);
    return query ? `${pathname}?${query}` : pathname;
  };

  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-4 text-sm text-muted-foreground", className)}
      {...props}
    >
      <span className="tabular-nums">
        {totalRecords !== undefined && `${formatNumber(totalRecords)} records · `}
        Page {formatNumber(Math.min(page, Math.max(totalPages, 1)))} of {formatNumber(Math.max(totalPages, 1))}
      </span>
      <div className="flex items-center gap-2">
        <PageLink href={hrefFor(page - 1)} enabled={hasPrevious}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
          Previous
        </PageLink>
        <PageLink href={hrefFor(page + 1)} enabled={hasNext}>
          Next
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
        </PageLink>
      </div>
    </nav>
  );
}

function PageLink({ href, enabled, children }: { href: string; enabled: boolean; children: React.ReactNode }) {
  if (!enabled) {
    return (
      <Button variant="outline" size="sm" disabled>
        {children}
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={href} scroll={false} replace>
        {children}
      </Link>
    </Button>
  );
}
