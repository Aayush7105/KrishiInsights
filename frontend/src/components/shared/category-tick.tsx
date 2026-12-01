type CategoryTickProps = {
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
  maxLength?: number;
};

function truncateLabel(label: string, max: number) {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

export function CategoryTick({ x, y, payload, maxLength = 18 }: CategoryTickProps) {
  const label = String(payload?.value ?? "");
  return (
    <text x={Number(x)} y={Number(y)} dy="0.355em" textAnchor="end" className="fill-muted-foreground">
      <title>{label}</title>
      {truncateLabel(label, maxLength)}
    </text>
  );
}
