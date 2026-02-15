import React from "react";

export function FieldError({ message }: { message?: string }): JSX.Element | null {
  if (!message) return null;
  return (
    <div className="error" style={{ fontSize: 12, marginTop: 6 }}>
      {message}
    </div>
  );
}
