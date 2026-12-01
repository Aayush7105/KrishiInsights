"use client";

import { useQueryParams } from "@/hooks/use-query-params";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type MetricToggleProps = {
  param: string;
  options: readonly { value: string; label: string }[];
  defaultValue: string;
  label: string;
  resets?: string[];
  disabled?: boolean;
  className?: string;
};

export function MetricToggle({ param, options, defaultValue, label, resets = [], disabled, className }: MetricToggleProps) {
  const { searchParams, setParams, isPending } = useQueryParams();

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      spacing={0}
      aria-label={label}
      aria-busy={isPending}
      disabled={disabled}
      value={searchParams.get(param) ?? defaultValue}
      onValueChange={(next) => {
        if (!next) return;
        const cleared = Object.fromEntries(resets.map((key) => [key, null]));
        setParams({ ...cleared, [param]: next === defaultValue ? null : next }, { resetPage: false });
      }}
      className={className}
    >
      {options.map((option) => (
        <ToggleGroupItem key={option.value} value={option.value} className="px-3">
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
