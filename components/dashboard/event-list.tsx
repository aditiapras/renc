"use client"

import { useDb } from "@/lib/convex-data"
import type { Db } from "@/lib/store"
import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import {
  CalendarDays,
  MoreVertical,
  TrendingUp,
  Wallet,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import type { OperationalStatus } from "@/lib/dummy-data/types"
import { formatCompactIDR, formatDate, formatPeriod } from "@/lib/format"
import { liveEventHpp } from "@/lib/event-costing"
import { StatusBadge } from "@/components/common/status-badge"

const statusStyles: Record<OperationalStatus, string> = {
  Inquiry: "bg-muted-foreground/40",
  Confirmed: "bg-blue-500",
  Preparation: "bg-amber-500",
  "In Progress": "bg-violet-500",
  Completed: "bg-emerald-500",
  Cancelled: "bg-red-500",
}

function useEventListData() {
  const db = useDb()
  const getCustomerById = (id: string) => db.customers.find((customer) => customer.id === id)
  return { ...db, getCustomerById }
}

function getInitials(name: string) {
  return name
    .split("&")
    .map((part) => part.trim().charAt(0))
    .join("")
    .toUpperCase()
}

function getMarginLabel(event: Db["events"][number], db: Db) {
  if (event.operationalStatus === "Cancelled") return "-"
  if (event.recognizedRevenue > 0) {
    const liveHpp = liveEventHpp(
      event,
      db.assetUsages,
      db.rentalOrders,
      db.receipts
    )
    return formatCompactIDR(event.recognizedRevenue - liveHpp)
  }
  return formatCompactIDR(event.contractValue - event.budgetBaseline)
}

export type EventListProps = {
  hideFinancials?: boolean
  readOnly?: boolean
  /** Filter bulan aktif "YYYY-MM". Kosong = semua event. */
  period?: string
}

export function EventList({
  hideFinancials = false,
  readOnly = false,
  period,
}: EventListProps) {
  const db = useEventListData()
  const t = useTranslations("dashboard.eventList")
  const tCommon = useTranslations("common")
  const tEventType = useTranslations("common.eventType")
  const { getCustomerById } = db
  const [selected, setSelected] = React.useState<Record<string, boolean>>({})
  const events = period
    ? db.events.filter((event) => event.eventDate.slice(0, 7) === period)
    : db.events

  if (events.length === 0) {
    return (
      <p className="rounded-lg border px-3 py-6 text-center text-sm text-muted-foreground">
        {t("empty", {
          period: period ? formatPeriod(period) : tCommon("thisPeriod"),
        })}
      </p>
    )
  }

  return (
    <div className="flex flex-col">
      {events.map((event) => {
        const customer = getCustomerById(event.customerId)

        return (
          <div
            key={event.id}
            className="group flex items-center border-b border-border transition-colors last:border-b-0 hover:bg-muted/50 rounded-xl"
          >
            {/* <div className="flex w-10 shrink-0 items-center py-2.5 pl-2">
              <Checkbox
                aria-label="Select row"
                className="cursor-pointer align-middle"
                checked={Boolean(selected[event.id])}
                onCheckedChange={(checked) =>
                  setSelected((prev) => {
                    const next = { ...prev }
                    if (checked) next[event.id] = true
                    else delete next[event.id]
                    return next
                  })
                }
              />
            </div> */}

            <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-2">
              <Avatar className="size-8 shrink-0">
                {customer?.avatarUrl && (
                  <AvatarImage
                    src={customer.avatarUrl}
                    alt={event.customerName}
                  />
                )}
                <AvatarFallback className="text-xs font-medium">
                  {getInitials(event.customerName)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  href={`/events/${event.id}`}
                  className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {event.customerName}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {event.venue}
                </p>
              </div>
            </div>

            <div className="hidden w-36 shrink-0 items-center px-2 py-2.5 md:flex">
              <StatusBadge
                dimension="operational"
                status={event.operationalStatus}
              />
            </div>

            <div className="hidden w-36 shrink-0 items-center px-2 py-2.5 xl:flex">
              <Badge variant="secondary-indigo">{tEventType(event.type)}</Badge>
            </div>

            <div className="hidden w-36 shrink-0 items-center px-2 py-2.5 xl:flex">
              <Badge variant="secondary-indigo">{event.code}</Badge>
            </div>

            <div className="hidden w-36 shrink-0 items-center gap-1.5 px-2 py-2.5 text-sm text-muted-foreground lg:flex">
              <CalendarDays className="size-3.5 shrink-0" />
              <span >{formatDate(event.eventDate)}</span>
            </div>

            {!hideFinancials && (
              <>
                <div className="hidden w-36 shrink-0 items-center gap-1.5 px-2 py-2.5 text-sm text-muted-foreground xl:flex">
                  <Wallet className="size-3.5 shrink-0" />
                  <span >
                    {formatCompactIDR(event.contractValue)}
                  </span>
                </div>

                <div className="hidden w-36 shrink-0 items-center gap-1.5 px-2 py-2.5 text-sm text-muted-foreground xl:flex">
                  <TrendingUp className="size-3.5 shrink-0" />
                  <span >{getMarginLabel(event, db)}</span>
                </div>
              </>
            )}

            {!readOnly && (
              <div className="flex w-12 shrink-0 items-center justify-end px-2 py-2.5">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${tCommon("menu")} ${event.customerName}`}
                >
                  <MoreVertical />
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
