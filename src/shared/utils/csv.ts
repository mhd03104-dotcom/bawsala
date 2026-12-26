/**
 * CSV that Excel opens in columns with French settings (semicolons) and with Arabic intact (BOM).
 * Text starting like a formula is quoted out, so a name can never run as one.
 */
export function excelCsv(rows: (string | number | null)[][]): string {
  const cell = (v: string | number | null) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
