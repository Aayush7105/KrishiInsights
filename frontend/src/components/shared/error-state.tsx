import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { isApiError } from "@/lib/api/errors";

const TITLES: Record<string, string> = {
  network_error: "The API is unreachable",
  database_unavailable: "The database is unavailable",
  not_found: "Not found",
  invalid_filter: "These filters can't be combined",
  validation_error: "Invalid filter value",
};

const FALLBACK_MESSAGE = "Something went wrong while loading data. Check that the KrishiInsights API is running, then try again.";

function describe(error: unknown, digest: string | undefined) {
  if (!(error instanceof Error) || !error.message) return FALLBACK_MESSAGE;
  if (digest && error.message.startsWith("An error occurred in the Server Components render")) return FALLBACK_MESSAGE;
  return error.message;
}

type ErrorStateProps = Omit<React.ComponentProps<typeof Empty>, "title"> & {
  error: unknown;
  title?: React.ReactNode;
};

export function ErrorState({ error, title, children, ...props }: ErrorStateProps) {
  const code = isApiError(error) ? error.code : undefined;
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  const message = describe(error, digest);

  return (
    <Empty role="alert" {...props}>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="bg-destructive/10 text-destructive">
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{title ?? (code && TITLES[code]) ?? "Couldn't load this data"}</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
        {digest && <EmptyDescription className="text-xs">Reference: {digest}</EmptyDescription>}
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}
