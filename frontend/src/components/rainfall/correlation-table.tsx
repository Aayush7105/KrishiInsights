import { formatCorrelation, formatNumber, formatRainfall, formatYield } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { describeCorrelation, formatPValue, type CorrelationRow, type CorrelationScope } from "./correlation";
import { signTone } from "./series";

const FIRST_COLUMN: Record<CorrelationScope, string> = {
  seasonal: "Relationship",
  crop: "Crop · aligned rainfall",
  state: "State",
};

type CorrelationTableProps = {
  rows: CorrelationRow[];
  scope: CorrelationScope;
  yieldUnit?: string;
};

export function CorrelationTable({ rows, scope, yieldUnit }: CorrelationTableProps) {
  const showMeans = scope === "state";

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{FIRST_COLUMN[scope]}</TableHead>
          <TableHead className="text-right">Pearson r</TableHead>
          <TableHead>Reading</TableHead>
          <TableHead className="text-right">{scope === "state" ? "Years (n)" : "n"}</TableHead>
          <TableHead className="text-right">p-value</TableHead>
          <TableHead className="text-right">Spearman ρ</TableHead>
          {showMeans && <TableHead className="text-right">Mean monsoon rain</TableHead>}
          {showMeans && <TableHead className="text-right">Mean yield</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell className="min-w-40 font-medium whitespace-normal">
              {scope === "state" ? row.label : row.detail}
            </TableCell>
            <TableCell className={cn("text-right tabular-nums", signTone(row.r))}>{formatCorrelation(row.r)}</TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">{describeCorrelation(row.r)}</span>
                {row.significant ? (
                  <Badge variant="secondary">p &lt; 0.05</Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    Not significant
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(row.n)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatPValue(row.p)}</TableCell>
            <TableCell className={cn("text-right tabular-nums", signTone(row.rho))}>{formatCorrelation(row.rho)}</TableCell>
            {showMeans && <TableCell className="text-right tabular-nums">{formatRainfall(row.meanRainfallMm)}</TableCell>}
            {showMeans && <TableCell className="text-right tabular-nums">{formatYield(row.meanYield, yieldUnit)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
