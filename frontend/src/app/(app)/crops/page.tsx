import { Suspense } from "react";
import type { Metadata } from "next";
import { getFilters } from "@/lib/api";
import { getEnum, getInt, getString } from "@/lib/search-params";
import { ErrorState } from "@/components/shared/error-state";
import { FilterCombobox } from "@/components/shared/filters";
import { KpiGrid } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ComparePicker } from "@/components/crops/compare-picker";
import { CompareSection } from "@/components/crops/compare-section";
import {
  buildCatalog,
  findCropByName,
  groupLabel,
  parseCompareIds,
  PROFILE_ANCHOR,
} from "@/components/crops/crop-catalog";
import { CropProfileSection } from "@/components/crops/crop-profile-section";
import { RankingsSection } from "@/components/crops/rankings-section";
import { SectionHeading } from "@/components/shared/section-heading";
import { DEFAULT_MEASURE, MEASURES } from "@/lib/measures";

export const metadata: Metadata = { title: "Crop Analysis" };

const DEFAULT_CROP = "Rice";
const PRESETS = [
  ["Rice", "Wheat", "Maize"],
  ["Gram", "Arhar/Tur", "Moong(Green Gram)"],
];

export default async function CropsPage({ searchParams }: PageProps<"/crops">) {
  const sp = await searchParams;
  const metric = getEnum(sp, "metric", MEASURES) ?? DEFAULT_MEASURE;

  const header = (
    <PageHeader
      title="Crop Analysis"
      description="Which crops lead India's output, how one crop has performed over time, and how crop yields compare."
    />
  );

  let filters;
  try {
    filters = await getFilters();
  } catch (error) {
    return (
      <>
        {header}
        <ErrorState error={error} />
      </>
    );
  }

  const catalog = buildCatalog(filters.crops);
  const defaultCrop = findCropByName(catalog, DEFAULT_CROP) ?? catalog[0];
  const requestedId = getInt(sp, "crop_id", { min: 1 });
  const crop = catalog.find((item) => item.id === requestedId) ?? defaultCrop;
  const compareIds = parseCompareIds(getString(sp, "compare"), catalog);
  const presets = PRESETS.map((names) => ({
    label: names.join(", "),
    ids: names.flatMap((name) => findCropByName(catalog, name)?.id ?? []),
  })).filter((preset) => preset.ids.length >= 2);

  const cropOptions = catalog.map((item) => ({
    value: String(item.id),
    label: item.kind === "coconut" ? `${item.name} (nuts)` : item.name,
    group: groupLabel(item),
  }));

  return (
    <>
      {header}

      <section className="flex flex-col gap-4">
        <SectionHeading
          title="Crop rankings"
          description="The leading single crops nationally. Switch the measure to see who leads on volume, land or efficiency."
        />
        <Suspense fallback={<Skeleton className="h-[540px] rounded-xl" />}>
          <RankingsSection metric={metric} selectedCropId={crop?.id} />
        </Suspense>
      </section>

      {crop && (
        <section id={PROFILE_ANCHOR} className="flex scroll-mt-20 flex-col gap-4">
          <SectionHeading
            title={`Crop profile: ${crop.name}`}
            description="Totals, year-by-year trend, seasons and the regions that grow it most."
            actions={
              <FilterCombobox
                param="crop_id"
                label="Crop"
                options={cropOptions}
                defaultValue={defaultCrop ? String(defaultCrop.id) : undefined}
                searchPlaceholder="Search crops…"
                className="w-full @3xl/main:w-64"
              />
            }
          />
          {requestedId !== undefined && requestedId !== crop.id && (
            <p className="text-sm text-muted-foreground">
              No crop with id {requestedId}; showing {crop.name} instead.
            </p>
          )}
          <Suspense fallback={<ProfileSkeleton />}>
            <CropProfileSection crop={crop} />
          </Suspense>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <SectionHeading
          title="Compare crop yields"
          description="Overlay the yield of 2 to 4 field crops. Coconut (nuts/ha) and aggregate rows can't be mixed in."
          actions={<ComparePicker catalog={catalog} />}
        />
        <Suspense fallback={<Skeleton className="h-[440px] rounded-xl" />}>
          <CompareSection crops={compareIds.flatMap((id) => catalog.find((item) => item.id === id) ?? [])} presets={presets} />
        </Suspense>
      </section>
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <KpiGrid className="@5xl/main:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-xl" />
        ))}
      </KpiGrid>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
