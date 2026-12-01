import type { Metadata } from "next";
import { getFilters, getRainfallCorrelations, getRainfallRegions, getRainfallTrends } from "@/lib/api";
import { getEnum, getInt } from "@/lib/search-params";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CORRELATION_SCOPES } from "@/components/rainfall/correlation";
import { CorrelationSection } from "@/components/rainfall/correlation-section";
import { RainfallFilters } from "@/components/rainfall/rainfall-filters";
import { RainfallTrendSection } from "@/components/rainfall/rainfall-trend-section";
import { StateRainfallCard } from "@/components/rainfall/state-rainfall-card";

export const metadata: Metadata = { title: "Rainfall Analysis" };

const DEFAULT_SENSITIVITY_CROP = "Rice";

export default async function RainfallPage({ searchParams }: PageProps<"/rainfall">) {
  const sp = await searchParams;
  const stateId = getInt(sp, "state_id", { min: 1 });
  const yearA = getInt(sp, "start_year", { min: 1901, max: 2100 });
  const yearB = getInt(sp, "end_year", { min: 1901, max: 2100 });
  const [startYear, endYear] = yearA !== undefined && yearB !== undefined && yearA > yearB ? [yearB, yearA] : [yearA, yearB];
  const scope = getEnum(sp, "scope", CORRELATION_SCOPES) ?? "seasonal";
  const cropId = getInt(sp, "crop_id", { min: 1 });

  const [trends, regions, correlations, filters] = await Promise.allSettled([
    getRainfallTrends({ state_id: stateId, start_year: startYear, end_year: endYear }),
    getRainfallRegions(),
    getRainfallCorrelations({ scope: "all", crop_id: scope === "state" ? cropId : undefined }),
    getFilters(),
  ]);

  const filterData = filters.status === "fulfilled" ? filters.value : null;
  const crops = filterData?.crops ?? [];
  const defaultCrop = crops.find((crop) => crop.name === DEFAULT_SENSITIVITY_CROP);
  const selectedCrop = crops.find((crop) => crop.id === (cropId ?? defaultCrop?.id));
  const kharifCropNames = new Set(
    correlations.status === "fulfilled"
      ? (correlations.value.crop ?? []).filter((item) => item.aligned_rainfall === "Monsoon").map((item) => item.crop_name)
      : [],
  );
  if (selectedCrop) kharifCropNames.add(selectedCrop.name);
  const cropOptions = crops
    .filter((crop) => kharifCropNames.has(crop.name))
    .map((crop) => ({ value: String(crop.id), label: crop.name }));

  return (
    <>
      <PageHeader
        title="Rainfall Analysis"
        description="IMD rainfall since 1901: long-term trends, seasonal make-up, state comparison, and how rainfall relates to crop yield."
      />

      <RainfallFilters filters={filterData} startYear={startYear} endYear={endYear} />

      {trends.status === "fulfilled" ? (
        <RainfallTrendSection data={trends.value} />
      ) : (
        <SectionError error={trends.reason} />
      )}

      {regions.status === "fulfilled" ? (
        <StateRainfallCard data={regions.value} selectedStateId={stateId} />
      ) : (
        <SectionError error={regions.reason} />
      )}

      <Separator />

      {correlations.status === "fulfilled" ? (
        <CorrelationSection
          data={correlations.value}
          scope={scope}
          cropOptions={cropOptions}
          defaultCropId={defaultCrop ? String(defaultCrop.id) : undefined}
          cropName={selectedCrop?.name}
        />
      ) : (
        <SectionError error={correlations.reason} />
      )}
    </>
  );
}

function SectionError({ error }: { error: unknown }) {
  return (
    <Card>
      <CardContent>
        <ErrorState error={error} />
      </CardContent>
    </Card>
  );
}
