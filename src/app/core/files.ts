/** Saves rows as a CSV file that opens correctly in Excel, Tamil text included. */
export function saveCsv(filename: string, rows: unknown[][]) {
  // A leading = + - @ would run as a formula in Excel, so it is quoted as text.
  const cell = (value: unknown) => {
    const text = String(value ?? '');
    return `"${(/^[=+\-@\t]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`;
  };
  const lines = rows.map((row) => row.map(cell).join(','));
  saveFile(filename, new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }));
}

/** Downloads a file made in the browser. */
export function saveFile(filename: string, data: Blob) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
