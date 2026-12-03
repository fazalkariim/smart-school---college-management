import type { ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { Button } from "./Button";

export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-rule">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <div className="h-4 w-24 animate-pulse rounded bg-rule/70" />
          <div className="h-4 flex-1 animate-pulse rounded bg-rule/50" />
          <div className="hidden h-4 w-20 animate-pulse rounded bg-rule/70 sm:block" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNotice({ what, error, onRetry }: { what: string; error: unknown; onRetry?: () => void }) {
  const reason = error instanceof ApiError ? error.message : "Check your connection and try again.";
  return (
    <div role="alert" className="rounded-md border border-margin/40 bg-margin-wash px-4 py-4">
      <p className="font-semibold text-margin">Couldn’t load {what}.</p>
      <p className="mt-1 text-sm text-ink">{reason}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyNotice({ children }: { children: ReactNode }) {
  return <p className="py-10 text-muted">{children}</p>;
}
