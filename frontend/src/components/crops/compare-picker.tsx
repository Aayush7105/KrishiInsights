"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { useQueryParams } from "@/hooks/use-query-params";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type CatalogCrop, compareBlockReason, groupLabel, MAX_COMPARE, parseCompareIds } from "./crop-catalog";

export function ComparePicker({ catalog }: { catalog: CatalogCrop[] }) {
  const [open, setOpen] = useState(false);
  const { searchParams, setParams, isPending } = useQueryParams();
  const selected = parseCompareIds(searchParams.get("compare") ?? undefined, catalog);
  const byId = new Map(catalog.map((crop) => [crop.id, crop]));
  const groups = new Map<string, CatalogCrop[]>();
  for (const crop of catalog) groups.set(groupLabel(crop), [...(groups.get(groupLabel(crop)) ?? []), crop]);

  const update = (ids: number[]) => setParams({ compare: ids.length ? ids.join(",") : null });
  const toggle = (id: number) =>
    update(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id].slice(0, MAX_COMPARE));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selected.map((id) => (
        <Badge key={id} variant="secondary" className="gap-1 pr-1">
          {byId.get(id)?.name ?? `Crop ${id}`}
          <button
            type="button"
            onClick={() => toggle(id)}
            className="rounded-full p-0.5 hover:bg-foreground/10"
            aria-label={`Remove ${byId.get(id)?.name ?? id} from comparison`}
          >
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-3" />
          </button>
        </Badge>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-busy={isPending}
            aria-label="Choose crops to compare"
            className="font-normal"
          >
            {selected.length ? `${selected.length} of ${MAX_COMPARE} crops` : "Choose crops"}
            <HugeiconsIcon icon={UnfoldMoreIcon} strokeWidth={2} className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="end">
          <Command>
            <CommandInput placeholder="Search crops…" />
            <CommandList>
              <CommandEmpty>No matches.</CommandEmpty>
              {[...groups].map(([group, crops]) => (
                <CommandGroup key={group} heading={group}>
                  {crops.map((crop) => {
                    const checked = selected.includes(crop.id);
                    const reason = compareBlockReason(crop);
                    const full = !checked && selected.length >= MAX_COMPARE;
                    return (
                      <CommandItem
                        key={crop.id}
                        value={`${crop.name} ${crop.id}`}
                        disabled={Boolean(reason) || full}
                        onSelect={() => toggle(crop.id)}
                      >
                        <Checkbox checked={checked} aria-hidden tabIndex={-1} className="pointer-events-none" />
                        <span className="truncate">{crop.name}</span>
                        {reason && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{reason}</span>}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">
            <span>Up to {MAX_COMPARE} crops, t/ha only</span>
            <Button variant="ghost" size="sm" disabled={!selected.length} onClick={() => update([])}>
              Clear
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
