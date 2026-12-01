import { cn } from "@/lib/utils";
import { FilterBar } from "@/components/shared/filters";
import { Skeleton } from "@/components/ui/skeleton";

const FILTER_WIDTHS = [
  "col-span-2 sm:w-44",
  "col-span-2 sm:w-44",
  "col-span-2 sm:w-44",
  "col-span-2 sm:w-40",
  "sm:w-36",
  "sm:w-36",
];

export default function Loading() {
  return (
    <div className="flex flex-col gap-4 md:gap-6" aria-busy aria-label="Loading records">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <FilterBar>
        {FILTER_WIDTHS.map((width, index) => (
          <Skeleton key={index} className={cn("h-[3.75rem]", width)} />
        ))}
      </FilterBar>
      <Skeleton className="h-5 w-72 max-w-full" />
      <Skeleton className="h-[40rem] rounded-xl" />
    </div>
  );
}
