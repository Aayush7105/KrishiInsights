import type { NextRequest } from "next/server";
import { SUMMARY_REPORT_PARAMS, proxyReport } from "@/lib/api/reports";

export function GET(request: NextRequest) {
  return proxyReport("/api/v1/reports/summary.pdf", request.nextUrl.searchParams, SUMMARY_REPORT_PARAMS);
}
