"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ChartLineData01Icon } from "@hugeicons/core-free-icons";
import { useQueryParams } from "@/hooks/use-query-params";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";

export function ComparePrompt({ presets }: { presets: { label: string; ids: number[] }[] }) {
  const { setParams, isPending } = useQueryParams();

  return (
    <Card>
      <CardContent>
        <EmptyState
          icon={<HugeiconsIcon icon={ChartLineData01Icon} strokeWidth={2} />}
          title="Pick 2 to 4 crops to compare"
          description="Their yearly yields are drawn on one chart over the years they all have records."
        >
          {presets.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {presets.map((preset) => (
                <Button
                  key={preset.label}
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setParams({ compare: preset.ids.join(",") })}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          )}
        </EmptyState>
      </CardContent>
    </Card>
  );
}
