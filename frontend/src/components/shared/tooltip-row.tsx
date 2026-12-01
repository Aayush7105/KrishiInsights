import { cn } from "@/lib/utils";

type TooltipRowProps = {
  label: React.ReactNode;
  value: React.ReactNode;
  color?: string;
  note?: React.ReactNode;
};

export function TooltipRow({ label, value, color, note }: TooltipRowProps) {
  return (
    <div className="flex w-full min-w-40 flex-col gap-0.5">
      <div className="flex items-center gap-2">
        {color && <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: color }} />}
        <span className="text-muted-foreground">{label}</span>
        <span className="ml-auto pl-3 font-mono font-medium text-foreground tabular-nums">{value}</span>
      </div>
      {note && <span className="text-muted-foreground">{note}</span>}
    </div>
  );
}

export function TooltipPanel({ title, className, children }: Omit<React.ComponentProps<"div">, "title"> & { title: React.ReactNode }) {
  return (
    <div className={cn("grid min-w-48 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl", className)}>
      <div className="font-medium">{title}</div>
      {children}
    </div>
  );
}
