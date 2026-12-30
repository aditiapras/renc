"use client"

export type CsvCell = string | number | null | undefined

function csvCell(value: CsvCell) {
  const text = value === null || value === undefined ? "" : String(value)
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

/** Unduh baris data sebagai file CSV (UTF-8 + BOM) memakai Blob, tanpa dependensi. */
export function downloadCsv(filename: string, rows: CsvCell[][]) {
  const content = rows.map((row) => row.map(csvCell).join(",")).join("\r\n")
  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;",
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}
