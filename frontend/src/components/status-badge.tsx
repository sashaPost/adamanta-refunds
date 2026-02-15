import React from "react";
import type { RefundStatus } from "../api/types";

const LABEL: Record<RefundStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: RefundStatus }): JSX.Element {
  return (
    <span className="badge" title={status}>
      <span aria-hidden="true">●</span>
      {LABEL[status]}
    </span>
  );
}
