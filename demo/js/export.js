export function safeCsvCell(value) {
  let text = String(value ?? "");
  if (/^(?:[\s\u0000-\u001f\u007f\ufeff]*[=+\-@]|[\t\r\n])/.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}

export function csvText(rows) {
  return rows.map(row => row.map(safeCsvCell).join(",")).join("\n");
}

export function downloadCsv(rows, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csvText(rows)], { type: "text/csv" }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
