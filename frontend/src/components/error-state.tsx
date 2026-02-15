import React from "react";
import type { ApiError } from "../api/http";

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}): JSX.Element {
  const msg =
    error && typeof error === "object" && "message" in error
      ? String((error as any).message)
      : "Something went wrong.";

  const status = error instanceof Error && "status" in (error as any)
    ? String((error as ApiError).status)
    : null;

  return (
    <div className="card" role="alert">
      <div className="error" style={{ fontWeight: 600 }}>
        {status ? `Request failed (${status})` : "Request failed"}
      </div>
      <div className="muted" style={{ marginTop: 6 }}>
        {msg}
      </div>
      {onRetry ? (
        <div style={{ marginTop: 12 }}>
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
