"use client"

import * as React from "react"
import Link from "next/link"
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
import { events } from "@/lib/dummy-data/events"
import { useCustomers } from "@/components/events/customers-provider"
import type { Customer, EventRecord } from "@/lib/dummy-data/types"
import { formatCompactIDR, formatDate } from "@/lib/format"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatLabel } from "@/lib/format"

const eventHelper = createColumnHelper<DataTableFeatures, EventRecord>()

const eventColumns = eventHelper.columns([
  eventHelper.accessor(
    (row) => `${row.code} ${row.customerName} ${row.venue}`,
    {
      id: "event",
      header: "Event",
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
      header: "Customer",
      cell: (info) => {
        const event = info.row.original
        return (
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              {event.customerName}
            </div>
            <div className="text-xs text-muted-foreground">
              {event.venue}
            </div>
          </div>
        )
      },
    }
  ),
  eventHelper.accessor("type", {
    header: "Jenis",
    cell: (info) => (
      <Badge variant="outline-indigo">{formatLabel(String(info.getValue()))}</Badge>
    ),
  }),
  eventHelper.accessor("eventDate", {
    header: "Tanggal",
    cell: (info) => formatDate(info.getValue()),
  }),
  eventHelper.accessor("operationalStatus", {
    header: "Status",
    cell: (info) => (
      <div className="flex flex-wrap items-center gap-1">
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
    header: "Nilai Kontrak",
    cell: (info) => formatCompactIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums" },
  }),
])

const eventFilters: DataTableFilter[] = [
  {
    columnId: "operationalStatus",
    label: "Status Operasional",
    options: [
      "Inquiry",
      "Confirmed",
      "Preparation",
      "In Progress",
      "Completed",
      "Cancelled",
    ].map((value) => ({ label: value, value })),
  },
  {
    columnId: "type",
    label: "Jenis Acara",
    options: ["Wedding", "Engagement"].map((value) => ({
      label: value,
      value,
    })),
  },
]

export function EventsTable() {
  return (
    <DataTable
      data={events}
      columns={
        eventColumns as Array<ColumnDef<DataTableFeatures, EventRecord, unknown>>
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Cari event, pelanggan, venue..."
      enableFilter
      filters={eventFilters}
      enablePagination
      pageSize={10}
      emptyMessage="Belum ada event."
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}

type CustomerRow = Customer & {
  eventCount: number
  totalContractValue: number
}

const customerHelper = createColumnHelper<DataTableFeatures, CustomerRow>()

const customerColumns = customerHelper.columns([
  customerHelper.accessor("name", {
    header: "Nama", cell: ({ row }) => {
      return <div className="flex items-center gap-2">
        <Avatar>
          <AvatarImage src={row.original.avatarUrl} alt={row.original.name} />
          <AvatarFallback>{row.original.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          {row.original.name}
          <span className="text-muted-foreground text-xs">{row.original.email}</span>
        </div>
      </div>
    }
  }),
  customerHelper.accessor("phone", { header: "Telepon" }),
  customerHelper.accessor("address", { header: "Alamat" }),
  customerHelper.accessor("totalContractValue", {
    header: "Total Nilai Kontrak",
    cell: (info) => formatCompactIDR(info.getValue()),
    meta: { cellClassName: "text-right tabular-nums", headerClassName: "text-right tabular-nums" },
  }),
])

export function CustomersTable() {
  const { customers } = useCustomers()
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
    [customers]
  )

  return (
    <DataTable
      data={customerRows}
      columns={
        customerColumns as Array<
          ColumnDef<DataTableFeatures, CustomerRow, unknown>
        >
      }
      getRowId={(row) => row.id}
      enableGlobalSearch
      searchPlaceholder="Cari pelanggan..."
      enablePagination
      pageSize={10}
      emptyMessage="Belum ada pelanggan."
      classNames={{
        table: "rounded-lg border",
        headerRow: "bg-muted/30",
      }}
    />
  )
}
