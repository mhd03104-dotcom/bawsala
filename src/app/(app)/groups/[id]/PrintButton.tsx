"use client";

export function PrintButton({ label }: { label: string }) {
  return (
    <button className="btn pri" type="button" onClick={() => window.print()}>
      {label}
    </button>
  );
}
