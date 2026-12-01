import type { NextRequest } from "next/server";
import { RECORDS_REPORT_PARAMS, proxyReport } from "@/lib/api/reports";

export function GET(request: NextRequest) {
  return proxyReport("/api/v1/reports/records.csv", request.nextUrl.searchParams, RECORDS_REPORT_PARAMS);
}
