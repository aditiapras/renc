import type { BadgeVariant } from "@/components/ui/badge"

const successStatuses = new Set([
  "paid",
  "completed",
  "posted",
  "approved",
  "closed",
  "returned",
  "done",
  "active",
  "applied",
  "available",
  "billed",
  "received",
  "purchase_in",
  "transfer_in",
  "return_event",
  "opening",
  "inflow",
  "ok",
  "lunas",
])

const warningStatuses = new Set([
  "partial",
  "needs review",
  "pending",
  "accrued",
  "held",
  "maintenance",
  "reserved",
  "preparation",
  "in progress",
  "opname_adjust",
  "planned",
  "issued",
])

const dangerStatuses = new Set([
  "overdue",
  "unpaid",
  "cancelled",
  "conflict",
  "damaged",
  "lost",
  "reversed",
  "unmatched",
  "forfeited",
  "rejected",
  "expired",
])

const infoStatuses = new Set([
  "confirmed",
  "in_use",
  "out",
  "bank",
  "kas",
  "transfer",
  "deposit",
  "draft",
  "inquiry",
  "issued_event",
  "issue_event",
  "transfer_out",
])

export function getBadgeVariant(status: string): BadgeVariant {
  const value = status.toLowerCase()

  if (successStatuses.has(value)) return "secondary-emerald"
  if (warningStatuses.has(value)) return "secondary-amber"
  if (dangerStatuses.has(value)) return "secondary-rose"
  if (infoStatuses.has(value)) return "secondary-sky"
  return "outline-slate"
}
