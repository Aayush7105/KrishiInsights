import { cn } from "@/lib/utils";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

type KpiCardProps = React.ComponentProps<typeof Card> & {
  label: React.ReactNode;
  value: React.ReactNode;
  unit?: React.ReactNode;
  footnote?: React.ReactNode;
};

export function KpiCard({ label, value, unit, footnote, className, ...props }: KpiCardProps) {
  return (
    <Card className={cn("@container/card", className)} {...props}>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="flex items-baseline gap-1.5 text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
          {value}
          {unit && <span className="text-sm font-normal text-muted-foreground">{unit}</span>}
        </CardTitle>
      </CardHeader>
      {footnote && <CardFooter className="mt-auto text-sm text-muted-foreground">{footnote}</CardFooter>}
    </Card>
  );
}

export function KpiGrid({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("grid grid-cols-2 gap-4 @5xl/main:grid-cols-4", className)}
      {...props}
    />
  );
}
