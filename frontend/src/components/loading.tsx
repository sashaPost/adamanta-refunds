import React from "react";

export function Loading({ label = "Loading…" }: { label?: string }): JSX.Element {
  return (
    <div className="card" aria-busy="true" aria-live="polite">
      {label}
    </div>
  );
}
