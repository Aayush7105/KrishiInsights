"use client";

import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ReloadIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/shared/error-state";

export default function ErrorBoundary({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState error={error} className="min-h-96 border">
      <Button variant="outline" onClick={() => retry()}>
        <HugeiconsIcon icon={ReloadIcon} strokeWidth={2} />
        Try again
      </Button>
    </ErrorState>
  );
}
