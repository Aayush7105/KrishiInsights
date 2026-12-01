import { cn } from "@/lib/utils";

export const SOURCES = {
  des: "Source: DES, Ministry of Agriculture & Farmers Welfare · 1997–2015",
  imd: "Source: India Meteorological Department (IMD) · 1901–2015, mapped from subdivisions to states",
} as const;

export const BALE_CONVERSION_NOTE =
  "Converted from bales to tonnes using DES bale weights (cotton 170 kg, jute/mesta/sannhamp 180 kg).";

export function SourceNote({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-xs text-muted-foreground", className)} {...props} />;
}
