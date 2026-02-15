import React from "react";
import { Link } from "react-router-dom";

export function NotFoundPage(): JSX.Element {
  return (
    <div className="card">
      <h1 style={{ marginTop: 0 }}>Not found</h1>
      <p className="muted">That page does not exist.</p>
      <Link to="/refunds">Go to refunds</Link>
    </div>
  );
}
