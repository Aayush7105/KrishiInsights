import type { AgriculturalRecordItem } from "@/lib/api";
import { UNIT, cropUnits, formatNumber, formatYieldValue, titleCase, toUnit } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableHead } from "@/components/shared/sortable-head";
import { DEFAULT_SORT } from "./sorting";

type RecordsTableProps = {
  rows: AgriculturalRecordItem[];
  sortBy: string;
  sortOrder: string;
  partialYears: number[];
  aggregateCropIds: number[];
};

export function RecordsTable({ rows, sortBy, sortOrder, partialYears, aggregateCropIds }: RecordsTableProps) {
  const sort = { sortBy, sortOrder, defaultSort: DEFAULT_SORT };

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <SortableHead column="state_name" firstOrder="asc" {...sort}>
            State
          </SortableHead>
          <SortableHead column="district_name" firstOrder="asc" {...sort}>
            District
          </SortableHead>
          <SortableHead column="crop_name" firstOrder="asc" {...sort}>
            Crop
          </SortableHead>
          <TableHead>Season</TableHead>
          <SortableHead column="year" align="right" {...sort}>
            Year
          </SortableHead>
          <SortableHead column="area" align="right" {...sort}>
            Area (ha)
          </SortableHead>
          <SortableHead column="production" align="right" {...sort}>
            Production (t)
          </SortableHead>
          <SortableHead column="yield" align="right" {...sort}>
            Yield (t/ha)
          </SortableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <RecordRow
            key={row.id}
            row={row}
            isPartialYear={partialYears.includes(row.year)}
            isAggregate={aggregateCropIds.includes(row.crop_id)}
          />
        ))}
      </TableBody>
    </Table>
  );
}

function RecordRow({ row, isPartialYear, isAggregate }: { row: AgriculturalRecordItem; isPartialYear: boolean; isAggregate: boolean }) {
  const fallback = cropUnits(row.crop_name);
  const productionUnit = toUnit(row.production_unit) ?? fallback.production;
  const yieldUnit = toUnit(row.yield_unit) ?? fallback.yield;
  const isNuts = productionUnit === UNIT.nuts;

  return (
    <TableRow>
      <TableCell>{row.state_name}</TableCell>
      <TableCell>{titleCase(row.district_name)}</TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-1.5">
          {row.crop_name}
          {isAggregate && (
            <Badge variant="outline" title="Sum of other crops; don't add it to individual crops">
              aggregate
            </Badge>
          )}
        </span>
      </TableCell>
      <TableCell>{row.season}</TableCell>
      <TableCell className="text-right tabular-nums">
        {isPartialYear && (
          <Badge variant="outline" className="mr-1.5" title="Partial reporting year">
            partial
          </Badge>
        )}
        {row.year}
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(row.area, { decimals: 2 })}</TableCell>
      <TableCell className="text-right tabular-nums">
        {formatNumber(row.production, { decimals: isNuts ? 0 : 2 })}
        <UnitSuffix unit={productionUnit} expected={UNIT.tonnes} />
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatYieldValue(row.yield_amount, yieldUnit)}
        <UnitSuffix unit={yieldUnit} expected={UNIT.tonnesPerHectare} />
      </TableCell>
    </TableRow>
  );
}

function UnitSuffix({ unit, expected }: { unit: string; expected: string }) {
  if (unit === expected) return null;
  return <span className="ml-1 text-xs text-muted-foreground">{unit}</span>;
}
