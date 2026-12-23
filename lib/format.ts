export const QTY_SCALE = 1000

const monthNames = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
]

const monthShortNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]

function formatNumber(value: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits,
  }).format(value)
}

export function formatIDR(amount: number): string {
  const sign = amount < 0 ? "-" : ""
  return `${sign}Rp ${formatNumber(Math.abs(Math.round(amount)))}`
}

export function formatCompactIDR(amount: number): string {
  return formatIDR(amount)
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number)
  if (!year || !month || !day) return isoDate
  return `${String(day).padStart(2, "0")} ${monthShortNames[month - 1]} ${year}`
}

export function formatPeriod(period: string): string {
  const [year, month] = period.split("-").map(Number)
  if (!year || !month) return period
  return `${monthNames[month - 1]} ${year}`
}

export function formatMargin(revenue: number, hpp: number): string {
  if (revenue <= 0) return "—"
  const margin = ((revenue - hpp) / revenue) * 100
  return `${formatNumber(margin, 1)}%`
}

export function formatQty(scaledQty: number, unit: string): string {
  const qty = scaledQty / QTY_SCALE
  return `${formatNumber(qty, 3)} ${unit}`
}

export function formatLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ")
}
