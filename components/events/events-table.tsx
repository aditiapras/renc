"use client"

import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import {
  createColumnHelper,
  type ColumnDef,
} from "@tanstack/react-table"

import {
  DataTable,
  type DataTableFeatures,
  type DataTableFilter,
} from "@/components/common/data-table"
import { StatusBadge } from "@/components/common/status-badge"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { useEvents } from "@/lib/convex-data"
import { useCustomers } from "@/components/events/customers-provider"
import type { Customer, EventRecord } from "@/lib/dummy-data/types"
import { formatCompactIDR, formatDate } from "@/lib/format"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEventTypeLabel, useStatusLabel } from "@/lib/i18n-labels"

const eventHelper = createColumnHelper<DataTableFeatures, EventRecord>()

function buildEventColumns(
  col: (key: string) => string,
  eventTypeLabel: (value: string) => string
) {
  return eventHelper.columns([
    eventHelper.accessor(
      (row) => `${row.code} ${row.customerName} ${row.venue}`,
      {
        id: "event",
        header: col("event"),
        cell: (info) => {
          const event = info.row.original
          return (
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <Link
                  href={`/events/${event.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {event.code}
                </Link>
              </div>
            </div>
          )
        },
      }
    ),
    eventHelper.accessor(
      (row) => `${row.code} ${row.customerName} ${row.venue}`,
      {
        id: "Customer",
        header: col("customer"),
        cell: (info) => {
          const event = info.row.original
          return (
            <div className="flex min-w-0 items-baseline gap-2">
              <span>{event.customerName}</span>
              <span className="text-xs text-muted-foreground">
                {event.venue}
              </span>
            </div>
          )
        },
      }
    ),
    eventHelper.accessor("type", {
      header: col("type"),
      cell: (info) => (
        <Badge variant="outline-indigo">
          {eventTypeLabel(String(info.getValue()))}
        </Badge>
      ),
    }),
    eventHelper.accessor("eventDate", {
      header: col("date"),
      cell: (info) => formatDate(info.getValue()),
    }),
    eventHelper.accessor("operationalStatus", {
      header: col("status"),
      cell: (info) => (
        <div className="flex items-center gap-1">
          <StatusBadge
            dimension="operational"
            status={info.getValue()}
          />
          <StatusBadge
            dimension="payment"
            status={info.row.original.paymentStatus}
          />
        </div>
      ),
    }),
    eventHelper.accessor("contractValue", {
      header: col("contractValue"),
      cell: (info) => formatCompactIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums" },
    }),
    eventHelper.accessor("cancellationRevenue", {
      header: col("forfeitedDp"),
      cell: (info) => {
        const event = info.row.original
        if (event.operationalStatus !== "Cancelled") return "-"
        return formatCompactIDR(event.cancellationRevenue ?? 0)
      },
      meta: { cellClassName: "text-right tabular-nums" },
    }),
  ])
}

export function EventsTable() {
  const events = useEvents()
  const t = useTranslations("events.list")
  const tColumns = useTranslations("events.list.columns")
  const tFilters = useTranslations("events.list.filters")
  const eventTypeLabel = useEventTypeLabel()
  const statusLabel = useStatusLabel()

  const eventColumns = React.useMemo(
    () => buildEventColumns((key) => tColumns(key), eventTypeLabel),
    [tColumns, eventTypeLabel]
  )

  const eventFilters: DataTableFilter[] = [
    {
      columnId: "operationalStatus",
      label: tFilters("operationalStatus"),
      options: [
        "Inquiry",
        "Confirmed",
        "Preparation",
        "In Progress",
        "Completed",
        "Cancelled",
      ].map((value) => ({ label: statusLabel(value), value })),
    },
    {
      columnId: "type",
      label: tFilters("eventType"),
      options: ["Wedding", "Engagement", "Pengajian", "Lainnya"].map((value) => ({
        label: eventTypeLabel(value),
        value,
      })),
    },
  ]

  return (
    <DataTable
      queryKey="events"
      data={events}
      columns={
        eventColumns as Array<ColumnDef<DataTableFeatures, EventRecord, unknown>>
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder={t("searchPlaceholder")}
      enableFilter
      filters={eventFilters}
      enablePagination
      pageSize={10}
      emptyMessage={t("empty")}
      classNames={{
        table: "overflow-hidden rounded-lg border",
        headerRow: "bg-muted",
      }}
    />
  )
}

type CustomerRow = Customer & {
  eventCount: number
  totalContractValue: number
}

const customerHelper = createColumnHelper<DataTableFeatures, CustomerRow>()

function buildCustomerColumns(col: (key: string) => string) {
  return customerHelper.columns([
    customerHelper.accessor("name", {
      header: col("name"), cell: ({ row }) => {
        return <div className="flex items-center gap-2">
          <Avatar>
            <AvatarImage src={row.original.avatarUrl} alt={row.original.name} />
            <AvatarFallback>{row.original.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex items-baseline gap-2">
            {row.original.name}
            <span className="text-muted-foreground text-xs">{row.original.email}</span>
          </div>
        </div>
      }
    }),
    customerHelper.accessor("phone", { header: col("phone") }),
    customerHelper.accessor("address", { header: col("address") }),
    customerHelper.accessor("totalContractValue", {
      header: col("totalContractValue"),
      cell: (info) => formatCompactIDR(info.getValue()),
      meta: { cellClassName: "text-right tabular-nums", headerClassName: "text-right tabular-nums" },
    }),
  ])
}

export function CustomersTable() {
  const { customers } = useCustomers()
  const events = useEvents()
  const t = useTranslations("events.list")
  const tColumns = useTranslations("events.list.customersColumns")
  const customerColumns = React.useMemo(
    () => buildCustomerColumns((key) => tColumns(key)),
    [tColumns]
  )
  const customerRows = React.useMemo<CustomerRow[]>(
    () =>
      customers.map((customer) => {
        const customerEvents = events.filter(
          (event) => event.customerId === customer.id
        )
        return {
          ...customer,
          eventCount: customerEvents.length,
          totalContractValue: customerEvents.reduce(
            (total, event) => total + event.contractValue,
            0
          ),
        }
      }),
    [customers, events]
  )

  return (
    <DataTable
      queryKey="customers"
      data={customerRows}
      columns={
        customerColumns as Array<
          ColumnDef<DataTableFeatures, CustomerRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder={t("customersSearchPlaceholder")}
      enablePagination
      pageSize={10}
      emptyMessage={t("customersEmpty")}
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}
