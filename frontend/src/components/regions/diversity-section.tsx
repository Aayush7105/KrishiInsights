import type { DiversityResponse } from "@/lib/api/types";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SOURCES, SourceNote } from "@/components/shared/source-note";
import { DiversityChart } from "./diversity-chart";

type DiversitySectionProps = {
  diversity: DiversityResponse;
  selectedStateId?: number;
};

export function DiversitySection({ diversity, selectedStateId }: DiversitySectionProps) {
  return (
    <ChartCard
      title="Crop diversity by state"
      description="Shannon diversity index (H′) of cultivated area. Higher means a state's farmland is spread across more crops; lower means a few crops dominate."
      footer={
        <>
          <span>
            H′ = −Σ pᵢ ln pᵢ, where pᵢ is a crop&apos;s share of cultivated area over the full record. Effective crops = e^H′.
          </span>
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      {diversity.items.length ? (
        <DiversityChart items={diversity.items} selectedStateId={selectedStateId} />
      ) : (
        <EmptyState title="No diversity data" description="The API returned no states." />
      )}
    </ChartCard>
  );
}
