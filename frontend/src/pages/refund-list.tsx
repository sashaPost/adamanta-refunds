import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { listRefunds } from "../api/refunds";
import type { RefundStatus } from "../api/types";
import { ErrorState } from "../components/error-state";
import { Loading } from "../components/loading";
import { StatusBadge } from "../components/status-badge";

const STATUS_OPTIONS: Array<{ value: "" | RefundStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export function RefundListPage(): JSX.Element {
  const [sp, setSp] = useSearchParams();
  const status = sp.get("status") || "";
  const country = sp.get("country") || "";

  const query = useQuery({
    queryKey: ["refunds", { status, country }],
    queryFn: () => listRefunds({ status: status || undefined, country: country || undefined }),
  });

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <header style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <h1 style={{ margin: 0 }}>Refunds</h1>
        <span className="muted">/api/v1/refunds/</span>
        <div style={{ marginLeft: "auto" }}>
          <Link to="/refunds/new">
            <button type="button">Create refund</button>
          </Link>
        </div>
      </header>

      <section className="card" aria-label="Filters">
        <div className="row">
          <div>
            <label htmlFor="status">Status</label>
            <select
              id="status"
              value={status}
              onChange={(e) => {
                const next = new URLSearchParams(sp);
                const v = e.target.value;
                if (!v) next.delete("status");
                else next.set("status", v);
                setSp(next, { replace: true });
              }}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="country">Country (ISO, e.g. PL)</label>
            <input
              id="country"
              value={country}
              onChange={(e) => {
                const next = new URLSearchParams(sp);
                const v = e.target.value.toUpperCase();
                if (!v) next.delete("country");
                else next.set("country", v);
                setSp(next, { replace: true });
              }}
              placeholder="PL"
              inputMode="text"
              maxLength={2}
            />
          </div>
        </div>
        <div className="help" style={{ marginTop: 10 }}>
          Filters are applied server-side.
        </div>
      </section>

      {query.isLoading ? <Loading /> : null}
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : null}

      {query.data ? (
        <section className="card" aria-label="Refunds list">
          {query.data.length === 0 ? (
            <div className="muted">No refunds found.</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Status</th>
                  <th>Country</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {query.data.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>{r.country || <span className="muted">—</span>}</td>
                    <td>
                      <span className="muted">{new Date(r.created_at).toLocaleString()}</span>
                    </td>
                    <td>
                      <Link to={`/refunds/${r.id}`}>Open</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}
    </div>
  );
}
