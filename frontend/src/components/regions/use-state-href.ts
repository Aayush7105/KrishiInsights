"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { toQueryString } from "@/lib/search-params";
import { DETAIL_ONLY_PARAMS } from "./options";

export function useStateHref() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return useCallback(
    (stateId: number) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const key of DETAIL_ONLY_PARAMS) next.delete(key);
      next.set("state_id", String(stateId));
      return `${pathname}?${toQueryString(next)}`;
    },
    [pathname, searchParams],
  );
}
