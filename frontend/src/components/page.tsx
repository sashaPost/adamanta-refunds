import React from "react";
import { NavLink } from "react-router-dom";

export function Page({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div className="container">
      <nav className="nav" aria-label="Primary">
        <NavLink to="/refunds">Refunds</NavLink>
        <NavLink to="/refunds/new">Create</NavLink>
        <span className="muted" style={{ marginLeft: "auto", fontSize: 12 }}>
          API: <a href="/api/docs/">/api/docs/</a>
        </span>
      </nav>
      {children}
    </div>
  );
}
