"use client";

import { useId, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FilterRemoveIcon, Tick02Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import type { FilterOption } from "@/lib/filter-options";
import { useQueryParams } from "@/hooks/use-query-params";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type FilterProps = {
  param: string;
  options: FilterOption[];
  label?: string;
  placeholder?: string;
  allLabel?: string;
  defaultValue?: string;
  resets?: string[];
  disabled?: boolean;
  className?: string;
};

const ALL = "__all__";

function groupOptions(options: FilterOption[]) {
  const groups = new Map<string, FilterOption[]>();
  for (const option of options) {
    const key = option.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), option]);
  }
  return [...groups];
}

function useFilterParam({ param, defaultValue, resets = [] }: Pick<FilterProps, "param" | "defaultValue" | "resets">) {
  const { searchParams, setParams, isPending } = useQueryParams();
  const value = searchParams.get(param) ?? defaultValue ?? "";
  const setValue = (next: string) => {
    const cleared = Object.fromEntries(resets.map((key) => [key, null]));
    setParams({ ...cleared, [param]: next === defaultValue ? null : next || null });
  };
  return { value, setValue, isPending };
}

function FilterField({ id, label, className, children }: { id: string; label?: string; className?: string; children: React.ReactNode }) {
  if (!label) return <div className={className}>{children}</div>;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function FilterSelect({
  param,
  options,
  label,
  placeholder = "Select",
  allLabel,
  defaultValue,
  resets,
  disabled,
  className,
}: FilterProps) {
  const id = useId();
  const { value, setValue, isPending } = useFilterParam({ param, defaultValue, resets });

  return (
    <FilterField id={id} label={label} className={className}>
      <Select
        value={value || (allLabel ? ALL : "")}
        onValueChange={(next) => setValue(next === ALL ? "" : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id} aria-label={label ?? placeholder} aria-busy={isPending} className="w-full min-w-36">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FilterField>
  );
}

export function FilterCombobox({
  param,
  options,
  label,
  placeholder = "Select",
  allLabel,
  defaultValue,
  resets,
  disabled,
  className,
  searchPlaceholder = "Search…",
  emptyText = "No matches.",
}: FilterProps & { searchPlaceholder?: string; emptyText?: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const { value, setValue, isPending } = useFilterParam({ param, defaultValue, resets });
  const selected = options.find((option) => option.value === value);
  const groups = groupOptions(options);

  const select = (next: string) => {
    setValue(next);
    setOpen(false);
  };

  return (
    <FilterField id={id} label={label} className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={label ?? placeholder}
            aria-busy={isPending}
            disabled={disabled}
            className="w-full min-w-44 justify-between font-normal"
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected?.label ?? (allLabel && !value ? allLabel : placeholder)}
            </span>
            <HugeiconsIcon icon={UnfoldMoreIcon} strokeWidth={2} className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-56 p-0" align="start">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              {allLabel && (
                <CommandGroup>
                  <CommandItem value={allLabel} onSelect={() => select("")}>
                    {allLabel}
                    <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className={cn("ml-auto", value ? "opacity-0" : "opacity-100")} />
                  </CommandItem>
                </CommandGroup>
              )}
              {groups.map(([group, items]) => (
                <CommandGroup key={group} heading={group || undefined}>
                  {items.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={`${option.label} ${option.value}`}
                      onSelect={() => select(option.value)}
                    >
                      {option.label}
                      <HugeiconsIcon
                        icon={Tick02Icon}
                        strokeWidth={2}
                        className={cn("ml-auto", option.value === value ? "opacity-100" : "opacity-0")}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </FilterField>
  );
}

export function ClearFiltersButton({
  params,
  children = "Clear filters",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick"> & { params?: string[] }) {
  const { searchParams, setParams } = useQueryParams();
  const keys = params ?? [...searchParams.keys()];
  const active = keys.filter((key) => searchParams.has(key));

  return (
    <Button
      variant="ghost"
      disabled={active.length === 0}
      onClick={() => setParams(Object.fromEntries(active.map((key) => [key, null])))}
      {...props}
    >
      <HugeiconsIcon icon={FilterRemoveIcon} strokeWidth={2} />
      {children}
    </Button>
  );
}

export function FilterBar({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap", className)} {...props} />;
}
