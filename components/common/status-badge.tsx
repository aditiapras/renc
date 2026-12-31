"use client"

import { useTranslations } from "next-intl"
import {
  Activity,
  Ban,
  CalendarCheck,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  FileText,
  Inbox,
  Landmark,
  Loader,
  Lock,
  LogOut,
  MinusCircle,
  Receipt,
  RotateCcw,
  Search,
  ShoppingCart,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Undo2,
  Wallet,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { formatLabel } from "@/lib/format"

export type StatusDimension =
  | "operational"
  | "costReview"
  | "payment"
  | "posting"
  | "general"

type StatusMeta = {
  label: string
  variant: BadgeVariant
  icon: LucideIcon
}

const statusMeta: Record<string, StatusMeta> = {
  inquiry: { label: "Inquiry", variant: "outline-slate", icon: Search },
  confirmed: { label: "Confirmed", variant: "secondary-sky", icon: CalendarCheck },
  preparation: { label: "Preparation", variant: "secondary-amber", icon: Wrench },
  in_progress: { label: "In Progress", variant: "secondary-violet", icon: Loader },
  completed: { label: "Completed", variant: "secondary-emerald", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", variant: "secondary-rose", icon: XCircle },
  draft: { label: "Draft", variant: "outline-slate", icon: FileText },
  needs_review: { label: "Needs Review", variant: "secondary-orange", icon: Eye },
  closed: { label: "Closed", variant: "secondary-teal", icon: Lock },
  unpaid: { label: "Unpaid", variant: "outline-rose", icon: XCircle },
  partial: { label: "Partial", variant: "secondary-amber", icon: Clock },
  paid: { label: "Paid", variant: "secondary-emerald", icon: CheckCircle2 },
  overpaid: { label: "Overpaid", variant: "secondary-fuchsia", icon: TrendingUp },
  overdue: { label: "Overdue", variant: "secondary-red", icon: TriangleAlert },
  approved: { label: "Approved", variant: "secondary-sky", icon: Check },
  posted: { label: "Posted", variant: "secondary-emerald", icon: CheckCircle2 },
  reversed: { label: "Reversed", variant: "secondary-rose", icon: RotateCcw },
  active: { label: "Active", variant: "secondary-emerald", icon: Activity },
  inactive: { label: "Inactive", variant: "outline-slate", icon: Ban },
  returned: { label: "Returned", variant: "secondary-cyan", icon: Undo2 },
  reserved: { label: "Reserved", variant: "secondary-indigo", icon: CalendarClock },
  conflict: { label: "Conflict", variant: "secondary-rose", icon: TriangleAlert },
  out: { label: "Out", variant: "secondary-amber", icon: LogOut },
  billed: { label: "Billed", variant: "secondary-emerald", icon: Receipt },
  accrued: { label: "Accrued", variant: "secondary-orange", icon: Clock },
  received: { label: "Received", variant: "secondary-sky", icon: Inbox },
  ordered: { label: "Ordered", variant: "secondary-indigo", icon: ShoppingCart },
  held: { label: "Held", variant: "secondary-amber", icon: Lock },
  deducted: { label: "Deducted", variant: "secondary-rose", icon: MinusCircle },
  applied: { label: "Applied", variant: "secondary-emerald", icon: CheckCircle2 },
  available: { label: "Available", variant: "secondary-emerald", icon: CheckCircle2 },
  in_use: { label: "In Use", variant: "secondary-sky", icon: Loader },
  maintenance: { label: "Maintenance", variant: "secondary-amber", icon: Wrench },
  damaged: { label: "Damaged", variant: "secondary-orange", icon: TriangleAlert },
  lost: { label: "Lost", variant: "secondary-red", icon: XCircle },
  rejected: { label: "Rejected", variant: "secondary-rose", icon: XCircle },
  low: { label: "Low", variant: "secondary-rose", icon: TriangleAlert },
  ok: { label: "OK", variant: "secondary-emerald", icon: CheckCircle2 },
  routine: { label: "Routine", variant: "secondary-sky", icon: Wrench },
  repair: { label: "Repair", variant: "secondary-amber", icon: Wrench },
  planned: { label: "Planned", variant: "secondary-amber", icon: CalendarClock },
  done: { label: "Done", variant: "secondary-emerald", icon: CheckCircle2 },
  achieved: { label: "Achieved", variant: "primary-emerald", icon: Trophy },
  open: { label: "Open", variant: "secondary-amber", icon: Clock },
  bank: { label: "Bank", variant: "secondary-sky", icon: Landmark },
  kas: { label: "Cash", variant: "secondary-emerald", icon: Wallet },
}

const dimensionLabels: Record<StatusDimension, string> = {
  operational: "Operational status",
  costReview: "Cost review status",
  payment: "Customer payment status",
  posting: "Posting status",
  general: "Status",
}

function normalizeStatus(status: string) {
  return status.trim().toLowerCase().replace(/\s+/g, "_")
}

export function getStatusMeta(status: string): StatusMeta {
  const key = normalizeStatus(status)
  return (
    statusMeta[key] ?? {
      label: formatLabel(status),
      variant: "outline-slate",
      icon: Circle,
    }
  )
}

export function getStatusVariant(dimension: StatusDimension, status: string) {
  return getStatusMeta(status).variant
}

export type StatusBadgeProps = {
  status: string
  dimension?: StatusDimension
  className?: string
}

export function StatusBadge({
  status,
  dimension = "general",
  className,
}: StatusBadgeProps) {
  const t = useTranslations("common.status")
  const tDimension = useTranslations("common.statusDimension")
  const meta = getStatusMeta(status)
  const key = normalizeStatus(status)
  const label = t.has(key) ? t(key) : meta.label
  const Icon = meta.icon

  return (
    <Badge
      variant={meta.variant}
      data-dimension={dimension}
      title={`${tDimension(dimension)}: ${label}`}
      className={cn(className)}
      icon={<Icon />}
    >
      {label}
    </Badge>
  )
}
