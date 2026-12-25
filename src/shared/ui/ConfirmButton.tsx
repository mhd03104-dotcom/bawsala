"use client";

/** Submit button that asks for confirmation first (for deletions). */
export function ConfirmButton({ label, question, className = "btn" }: { label: string; question: string; className?: string }) {
  return (
    <button
      type="submit"
      className={className}
      style={{ color: "var(--bad)" }}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
