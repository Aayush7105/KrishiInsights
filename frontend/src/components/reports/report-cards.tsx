import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { formatNumber } from "@/lib/format";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BALE_CONVERSION_NOTE, SOURCES, SourceNote } from "@/components/shared/source-note";
import { DownloadButton } from "./download-button";
import type { ContentItem } from "./summary-contents";

const CSV_COLUMNS = "state, district, crop, season, year, area + unit, production + unit, source production unit, yield + unit";

export function SummaryReportCard({ items, href, scope }: { items: ContentItem[]; href: string; scope: string }) {
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Summary report (PDF)</CardTitle>
        <CardDescription>{scope} · A4, about 2–3 pages</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.title} className="flex gap-3">
              <HugeiconsIcon
                icon={CheckmarkCircle02Icon}
                strokeWidth={2}
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{item.title}</span>
                <span className="text-sm text-muted-foreground">{item.detail}</span>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
      <CardFooter className="flex-col items-start gap-3 border-t">
        <DownloadButton href={href} fallbackFilename="krishiinsights_summary.pdf">
          Summary report (PDF)
        </DownloadButton>
        <SourceNote>Every page carries the generation time and the data sources. {SOURCES.des}</SourceNote>
      </CardFooter>
    </Card>
  );
}

export function RecordsCsvCard({ total, href, allCrops }: { total: number | null; href: string; allCrops: boolean }) {
  const empty = total === 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Filtered records (CSV)</CardTitle>
        <CardDescription>Every matching district record, the same rows as the Data Explorer, newest year first.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold tabular-nums">{formatNumber(total)}</span>
          <span className="text-sm text-muted-foreground">records</span>
        </p>
        <SourceNote>Columns: {CSV_COLUMNS}.</SourceNote>
        {allCrops && <SourceNote>Includes coconut (in nuts) and DES summary rows such as Total foodgrain.</SourceNote>}
        <SourceNote>Cotton, jute, mesta and sannhamp: {BALE_CONVERSION_NOTE}</SourceNote>
      </CardContent>
      <CardFooter className="border-t">
        <DownloadButton href={href} fallbackFilename="krishiinsights_records.csv" variant="outline" disabled={empty || total === null}>
          Filtered records (CSV){total !== null && !empty ? ` · ${formatNumber(total)}` : ""}
        </DownloadButton>
      </CardFooter>
    </Card>
  );
}
