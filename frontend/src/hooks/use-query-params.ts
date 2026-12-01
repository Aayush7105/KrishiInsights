"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useOptimistic, useTransition } from "react";
import { toQueryString } from "@/lib/search-params";

type QueryUpdates = Record<string, string | number | null | undefined>;

export function useQueryParams() {
  const router = useRouter();
  const pathname = usePathname();
  const currentParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setOptimisticQuery] = useOptimistic(currentParams.toString());
  const searchParams = useMemo(() => new URLSearchParams(query), [query]);

  const setParams = useCallback(
    (updates: QueryUpdates, { resetPage = true }: { resetPage?: boolean } = {}) => {
      const next = new URLSearchParams(query);
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      if (resetPage && !("page" in updates)) next.delete("page");
      const nextQuery = toQueryString(next);
      startTransition(() => {
        setOptimisticQuery(nextQuery);
        router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
      });
    },
    [pathname, query, router, setOptimisticQuery],
  );

  return { searchParams, setParams, isPending };
}
