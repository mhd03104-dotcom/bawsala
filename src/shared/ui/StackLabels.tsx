"use client";

import { useEffect } from "react";

/** On phones, tables with class "stack" show each cell with its column name. This fills those names in. */
export function StackLabels() {
  useEffect(() => {
    const label = () => {
      for (const cell of document.querySelectorAll<HTMLTableCellElement>(".stack td:not([data-l])")) {
        let i = 0;
        let p = cell.previousElementSibling as HTMLTableCellElement | null;
        while (p) {
          i += p.colSpan;
          p = p.previousElementSibling as HTMLTableCellElement | null;
        }
        cell.dataset.l = cell.closest("table")?.tHead?.rows[0]?.cells[i]?.textContent ?? "";
      }
    };
    label();
    const mo = new MutationObserver(label);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
