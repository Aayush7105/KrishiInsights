"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Download04Icon } from "@hugeicons/core-free-icons";
import type { AgriculturalRecordItem } from "@/lib/api";
import { Button } from "@/components/ui/button";

const COLUMNS: [header: string, value: (row: AgriculturalRecordItem) => string | number | null | undefined][] = [
  ["state", (row) => row.state_name],
  ["district", (row) => row.district_name],
  ["crop", (row) => row.crop_name],
  ["crop_category", (row) => row.crop_category],
  ["season", (row) => row.season],
  ["year", (row) => row.year],
  ["area", (row) => row.area],
  ["area_unit", (row) => row.area_unit],
  ["production", (row) => row.production],
  ["production_unit", (row) => row.production_unit],
  ["yield", (row) => row.yield_amount],
  ["yield_unit", (row) => row.yield_unit],
];

function toCsvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows: AgriculturalRecordItem[]) {
  const lines = [
    COLUMNS.map(([header]) => header).join(","),
    ...rows.map((row) => COLUMNS.map(([, value]) => toCsvCell(value(row))).join(",")),
  ];
  return lines.join("\n");
}

export function DownloadCsvButton({ rows, page }: { rows: AgriculturalRecordItem[]; page: number }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `krishiinsights-records-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Button variant="outline" size="sm" onClick={download} disabled={rows.length === 0}>
      <HugeiconsIcon icon={Download04Icon} strokeWidth={2} />
      Download CSV
    </Button>
  );
}
