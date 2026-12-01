import Link from "next/link";
import type { CropPerformanceResponse } from "@/lib/api";
import { formatArea, formatPercent, formatProduction, formatYield, titleCase } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Units = { production: string; area: string; yield: string };

type TopStatesProps = {
  rows: CropPerformanceResponse["top_states"];
  units: Units;
  zeroProduction: boolean;
};

export function TopStatesTable({ rows, units, zeroProduction }: TopStatesProps) {

  return (
    <ChartCard
      title={regionTitle(rows.length, "state", "states", zeroProduction)}
      description="National share is the state's part of this crop's total production across all years."
      footer={<SourceNote>{SOURCES.des}</SourceNote>}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>State</TableHead>
            <TableHead className="text-right">Production</TableHead>
            <TableHead className="text-right">Share</TableHead>
            <TableHead className="text-right">Yield</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.state_id}>
              <TableCell className="font-medium">
                <Link href={`/regions?state_id=${row.state_id}`} className="underline-offset-4 hover:underline">
                  {row.state_name}
                </Link>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatProduction(row.total_production, { unit: units.production, compact: true })}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatPercent(row.national_share_pct)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {zeroProduction ? "—" : formatYield(row.aggregate_yield, units.yield)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ChartCard>
  );
}

type TopDistrictsProps = {
  rows: CropPerformanceResponse["top_districts"];
  units: Units;
  zeroProduction: boolean;
};

export function TopDistrictsTable({ rows, units, zeroProduction }: TopDistrictsProps) {
  return (
    <ChartCard
      title={regionTitle(rows.length, "district", "districts", zeroProduction)}
      description="District totals across all years, with cultivated area and yield."
      footer={<SourceNote>{SOURCES.des}</SourceNote>}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>District</TableHead>
            <TableHead className="text-right">Production</TableHead>
            <TableHead className="text-right">Area</TableHead>
            <TableHead className="text-right">Yield</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.district_id}>
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{titleCase(row.district_name)}</span>
                  <span className="text-xs text-muted-foreground">{row.state_name}</span>
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatProduction(row.total_production, { unit: units.production, compact: true })}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatArea(row.total_area, { compact: true })}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {zeroProduction ? "—" : formatYield(row.aggregate_yield, units.yield)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ChartCard>
  );
}

function regionTitle(count: number, singular: string, plural: string, zeroProduction: boolean) {
  const subject = count === 1 ? `Top ${singular}` : `Top ${count} ${plural}`;
  return zeroProduction ? `${subject} in the records` : `${subject} by production`;
}
