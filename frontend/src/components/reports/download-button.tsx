"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download04Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";

type DownloadButtonProps = {
  href: string;
  fallbackFilename: string;
  children: React.ReactNode;
  disabled?: boolean;
  variant?: React.ComponentProps<typeof Button>["variant"];
};

function filenameFrom(disposition: string | null, fallback: string) {
  const match = disposition?.match(/filename="?([^";]+)"?/i);
  return match?.[1] ?? fallback;
}

async function errorMessage(response: Response) {
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  return body?.error?.message ?? `The download failed (${response.status}). Try again.`;
}

export function DownloadButton({ href, fallbackFilename, children, disabled, variant = "default" }: DownloadButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(href);
      if (!response.ok) {
        setError(await errorMessage(response));
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filenameFrom(response.headers.get("content-disposition"), fallbackFilename);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button variant={variant} onClick={download} disabled={disabled || pending} aria-busy={pending} className="w-full sm:w-auto">
        <HugeiconsIcon
          icon={pending ? Loading03Icon : Download04Icon}
          strokeWidth={2}
          className={pending ? "animate-spin" : undefined}
          data-icon="inline-start"
        />
        {pending ? "Preparing…" : children}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
