import React from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/http";
import { canUpdateRefundStatus, getRefund, updateRefundStatus } from "../api/refunds";
import type { RefundStatus } from "../api/types";
import { ErrorState } from "../components/error-state";
import { Loading } from "../components/loading";
import { StatusBadge } from "../components/status-badge";

function parseId(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function RefundDetailPage(): JSX.Element {
  const params = useParams();
  const id = parseId(params.id);
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ["refund", id],
    queryFn: () => getRefund(id as number),
    enabled: id !== null,
  });

  const isAdmin = useQuery({
    queryKey: ["refund", id, "can-update-status"],
    queryFn: () => canUpdateRefundStatus(id as number),
    enabled: id !== null,
    retry: false,
  });

  const statusMut = useMutation({
    mutationFn: (to: RefundStatus) =>
      updateRefundStatus(id as number, { status: to }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["refund", id] });
      qc.invalidateQueries({ queryKey: ["refunds"] });
    },
  });

  if (id === null) {
    return (
      <div className="card" role="alert">
        Invalid refund id.
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <header style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <h1 style={{ margin: 0 }}>Refund #{id}</h1>
        <span className="muted">GET /api/v1/refunds/{id}/</span>
        <div style={{ marginLeft: "auto" }}>
          <Link to="/refunds">Back to list</Link>
        </div>
      </header>

      {detail.isLoading ? <Loading /> : null}
      {detail.isError ? (
        <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
      ) : null}

      {detail.data ? (
        <>
          <section className="card">
            <div className="row">
              <div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Status
                </div>
                <div style={{ marginTop: 6 }}>
                  <StatusBadge status={detail.data.status} />
                </div>
              </div>
              <div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Country
                </div>
                <div style={{ marginTop: 6 }}>{detail.data.country || "—"}</div>
              </div>
            </div>

            <div className="row" style={{ marginTop: 12 }}>
              <div>
                <div className="muted" style={{ fontSize: 12 }}>
                  IBAN
                </div>
                <div style={{ marginTop: 6, wordBreak: "break-all" }}>
                  {detail.data.iban}
                </div>
              </div>
              <div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Created / Updated
                </div>
                <div style={{ marginTop: 6 }}>
                  <div className="muted">
                    {new Date(detail.data.created_at).toLocaleString()}
                  </div>
                  <div className="muted">
                    {new Date(detail.data.updated_at).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {isAdmin.data ? (
              <div style={{ marginTop: 14 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  Admin actions
                </div>
                <div className="actions">
                  <button
                    type="button"
                    onClick={() => statusMut.mutate("approved")}
                    disabled={statusMut.isPending || detail.data.status !== "pending"}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => statusMut.mutate("rejected")}
                    disabled={statusMut.isPending || detail.data.status !== "pending"}
                  >
                    Reject
                  </button>
                  {statusMut.isPending ? <span className="muted">Updating…</span> : null}
                </div>
                {statusMut.isError ? (
                  <div className="error" style={{ marginTop: 10 }}>
                    {statusMut.error instanceof ApiError && statusMut.error.status === 409
                      ? "This refund status has already changed. Refresh and try again."
                      : statusMut.error instanceof ApiError
                        ? statusMut.error.message
                        : "Failed to update status."}
                  </div>
                ) : null}
              </div>
            ) : null}

            {isAdmin.isError ? (
              <div className="help" style={{ marginTop: 12 }}>
                Admin actions are hidden (insufficient permissions).
              </div>
            ) : null}
          </section>

          <section className="card">
            <h2 style={{ margin: 0, fontSize: 16 }}>Items</h2>
            <div style={{ marginTop: 10 }}>
              {detail.data.items.length === 0 ? (
                <div className="muted">No items.</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Name</th>
                      <th>Qty</th>
                      <th>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.data.items.map((it, i) => (
                      <tr key={`${it.sku}-${i}`}>
                        <td>{it.sku}</td>
                        <td>{it.name}</td>
                        <td>{it.quantity}</td>
                        <td>{it.price ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section className="card">
            <h2 style={{ margin: 0, fontSize: 16 }}>Status history</h2>
            <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
              {detail.data.status_history.length === 0 ? (
                <div className="muted">No status changes yet.</div>
              ) : (
                detail.data.status_history
                  .slice()
                  .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
                  .map((h, idx) => (
                    <div key={idx} className="card" style={{ padding: 12 }}>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <span className="badge">
                          {h.from_status} → {h.to_status}
                        </span>
                        <span className="muted">
                          {new Date(h.changed_at).toLocaleString()}
                        </span>
                        <span className="muted">
                          by {h.changed_by.username || `user#${h.changed_by.id}`}
                        </span>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
