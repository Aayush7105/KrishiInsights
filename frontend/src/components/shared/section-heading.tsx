type SectionHeadingProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  id?: string;
};

export function SectionHeading({ title, description, actions, id }: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-3 @3xl/main:flex-row @3xl/main:items-end @3xl/main:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 id={id} className="text-lg font-semibold tracking-tight">
          {title}
        </h3>
        {description && <p className="text-sm text-pretty text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-end gap-2">{actions}</div>}
    </div>
  );
}
