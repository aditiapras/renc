"use client"

import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
  Info,
  Link2,
  MapPin,
  Phone,
  Receipt,
  ShoppingCart,
  Tag,
  Truck,
  Users,
  Wallet,
} from "lucide-react"

import { RentalReturnSheet, VendorDepositDialog, VendorPaymentDialog } from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useCollection } from "@/lib/store"
import { prepareDb } from "@/lib/derive"
import type {
  PurchaseOrder,
  RentalOrder,
  Vendor,
} from "@/lib/dummy-data/types"
import { formatLabel, formatCompactIDR, formatDate, formatIDR } from "@/lib/format"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { SectionAction } from "@/components/common/section-header"
import { StatusBadge } from "@/components/common/status-badge"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

function PurchasingSummaryStats() {
  const purchaseOrders = useCollection("purchaseOrders")
  const receipts = useCollection("receipts")
  const rentalOrders = useCollection("rentalOrders")
  const vendorDeposits = useCollection("vendorDeposits")
  const openOrders = purchaseOrders.filter(
    (order) => order.status === "partial" || order.status === "ordered"
  )
  const accruedReceipts = receipts.filter(
    (receipt) => receipt.status === "accrued"
  )
  const activeRentals = rentalOrders.filter((order) => order.status === "active")
  const heldDeposits = vendorDeposits.filter(
    (deposit) => deposit.status === "held"
  )

  const openOrderPercent = purchaseOrders.length
    ? Math.round((openOrders.length / purchaseOrders.length) * 100)
    : 0
  const accruedValue = accruedReceipts.reduce(
    (total, item) => total + item.total,
    0
  )
  const accruedPercent = receipts.length
    ? Math.round((accruedReceipts.length / receipts.length) * 100)
    : 0
  const activeRentalPercent = rentalOrders.length
    ? Math.round((activeRentals.length / rentalOrders.length) * 100)
    : 0
  const heldDepositValue = heldDeposits.reduce(
    (total, item) => total + item.amount,
    0
  )
  const totalDepositValue = vendorDeposits.reduce(
    (total, item) => total + item.amount,
    0
  )
  const heldDepositPercent = totalDepositValue
    ? Math.round((heldDepositValue / totalDepositValue) * 100)
    : 0

  return (
    <div className="grid gap-4 border-b pb-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Total Orders</p>
          <Badge variant="outline-slate">{purchaseOrders.length} PO</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {purchaseOrders.length}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            orders
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">In progress</span>
            <span className="tabular-nums">
              {openOrders.length}/{purchaseOrders.length}
            </span>
          </div>
          <Progress
            value={openOrderPercent}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {openOrders.length} orders belum selesai.{" "}
            <Link
              href="/purchasing?tabs=orders"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View orders
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Unbilled Receipts</p>
          <Badge
            variant={accruedReceipts.length > 0 ? "secondary-amber" : "secondary-emerald"}
          >
            {accruedReceipts.length} dokumen
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatIDR(accruedValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Dokumen akrual</span>
            <span className="tabular-nums">
              {accruedReceipts.length}/{receipts.length}
            </span>
          </div>
          <Progress
            value={accruedPercent}
            className="[&_[data-slot=progress-indicator]]:bg-amber-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {accruedReceipts.length} unbilled receipts.{" "}
            <Link
              href="/purchasing?tabs=receipts"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View receipts
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Active Rentals</p>
          <Badge variant="outline-slate">{rentalOrders.length} rental</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {activeRentals.length}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            in progress
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Rental in progress</span>
            <span className="tabular-nums">
              {activeRentals.length}/{rentalOrders.length}
            </span>
          </div>
          <Progress
            value={activeRentalPercent}
            className="[&_[data-slot=progress-indicator]]:bg-violet-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {activeRentals.length} rentals have not been returned.{" "}
            <Link
              href="/purchasing?tabs=rentals"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View rentals
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Open Vendor Deposits</p>
          <Badge
            variant={heldDeposits.length > 0 ? "secondary-rose" : "secondary-emerald"}
          >
            {heldDeposits.length} held
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatIDR(heldDepositValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">Held deposit</span>
            <span className="tabular-nums">
              {heldDeposits.length}/{vendorDeposits.length}
            </span>
          </div>
          <Progress
            value={heldDepositPercent}
            className="[&_[data-slot=progress-indicator]]:bg-rose-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {heldDepositPercent}% deposit masih held.{" "}
            <Link
              href="/purchasing?tabs=rentals"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View deposits
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export function PurchasingOverviewSection() {
  const purchaseOrders = useCollection("purchaseOrders")
  const receipts = useCollection("receipts")
  const rentalOrders = useCollection("rentalOrders")
  const vendorBills = useCollection("vendorBills")
  const vendorDeposits = useCollection("vendorDeposits")
  const events = useCollection("events")
  const vendors = useCollection("vendors")
  const getVendorById = (id: string) => vendors.find((vendor) => vendor.id === id)
  const eventCode = (eventId?: string) =>
    eventId ? events.find((event) => event.id === eventId)?.code ?? eventId : "-"
  const openOrders = purchaseOrders.filter(
    (order) => order.status === "partial" || order.status === "ordered"
  )
  const accruedReceipts = receipts.filter(
    (receipt) => receipt.status === "accrued"
  )
  const activeRentals = rentalOrders.filter((order) => order.status === "active")
  const heldDeposits = vendorDeposits.filter(
    (deposit) => deposit.status === "held"
  )

  return (
    <div className="flex flex-col gap-4">
      <PurchasingSummaryStats />

      {accruedReceipts.length > 0 && (
        <Alert variant="warning">
          <Receipt />
          <AlertTitle>Unbilled receipts (accrual)</AlertTitle>
          <AlertDescription>
            {accruedReceipts
              .map(
                (receipt) =>
                  `${receipt.number} - ${getVendorById(receipt.vendorId)?.name ?? receipt.vendorId} (${formatIDR(receipt.total)})`
              )
              .join(", ")}
            . The liability is recorded as accrued expense until the vendor invoice arrives.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>Orders Terbaru</SectionTitle>
        <SimpleTable
          rows={purchaseOrders}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "number",
              header: "PO Number",
              cell: (row) => (
                <Link
                  href={`/purchasing/orders/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "type",
              header: "Type",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Vendor Bills (Utang Vendor)</SectionTitle>
        <SimpleTable
          rows={vendorBills}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada tagihan vendor."
          columns={[
            { key: "number", header: "Bill No.", cell: (row) => row.number },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => {
                const name = getVendorById(row.vendorId)?.name
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            {
              key: "event",
              header: "Event",
              cell: (row) => eventCode(row.eventId),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: "Due Date",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Paid",
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Vendor Deposits</SectionTitle>
        <SimpleTable
          rows={vendorDeposits}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada deposit vendor."
          columns={[
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => {
                const name = getVendorById(row.vendorId)?.name
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "rental",
              header: "Rental Order",
              cell: (row) => row.rentalOrderId ?? "-",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <VendorPaymentDialog
          trigger={<SectionAction icon={Wallet}>Catat Pembayaran Vendor</SectionAction>}
        />
        <VendorDepositDialog
          trigger={<SectionAction icon={Wallet}>Catat Deposit Vendor</SectionAction>}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Active Rentals</SectionTitle>
        <SimpleTable
          rows={activeRentals}
          getRowKey={(row) => row.id}
          emptyMessage="No active rentals."
          columns={[
            {
              key: "number",
              header: "Rental No.",
              cell: (row) => (
                <Link
                  href={`/purchasing/rentals/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            { key: "event", header: "Event", cell: (row) => row.eventId },
            {
              key: "period",
              header: "Period",
              cell: (row) =>
                `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
            },
            {
              key: "deposit",
              header: "Deposit",
              cell: (row) => formatIDR(row.deposit),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function PurchaseOrderDetail({ order }: { order: PurchaseOrder }) {
  const receipts = useCollection("receipts")
  const vendorBills = useCollection("vendorBills")
  const events = useCollection("events")
  const vendors = useCollection("vendors")
  const getVendorById = (id: string) => vendors.find((vendor) => vendor.id === id)
  const relatedReceipts = receipts.filter(
    (receipt) => receipt.purchaseOrderId === order.id
  )
  const relatedBills = vendorBills.filter((bill) =>
    relatedReceipts.some((receipt) => receipt.invoiceNumber === bill.number)
  )
  const vendor = getVendorById(order.vendorId)
  const event = order.eventId
    ? events.find((item) => item.id === order.eventId)
    : undefined

  return (
    <div className="flex flex-col gap-4 mt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-poppins text-2xl">{order.number}</h1>
          <HeaderMeta
            rows={[
              {
                key: "info",
                icon: CalendarDays,
                children: (
                  <>
                    Ordered on{" "}
                    <span className="font-medium text-foreground">
                      {formatDate(order.date)}
                    </span>{" "}
                    · Type{" "}
                    <span className="font-medium text-foreground">
                      {formatLabel(order.type)}
                    </span>
                  </>
                ),
              },
            ]}
          />
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/purchasing?tabs=orders"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Return
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Orders"
          value={formatIDR(order.total)}
          description={`${order.lines.length} baris`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Received"
          value={
            relatedReceipts.length > 0
              ? formatIDR(
                  relatedReceipts.reduce((total, item) => total + item.total, 0)
                )
              : "None yet"
          }
          description={`${relatedReceipts.length} receipt documents`}
          icon={Receipt}
        />
        <StatCard
          title="Billing Status"
          value={
            relatedBills.length === 0
              ? "Not billed yet"
              : relatedBills.every((bill) => bill.status === "paid")
                ? "Lunas"
                : "Open"
          }
          description={`${relatedBills.length} related vendor bills`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Baris Orders</SectionTitle>
        <SimpleTable
          rows={order.lines}
          getRowKey={(row) => row.id}
          columns={[
            { key: "description", header: "Description", cell: (row) => row.description },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => `${row.qty} ${row.unit}`,
              className: "text-right tabular-nums",
            },
            {
              key: "unitPrice",
              header: "Unit Price",
              cell: (row) => formatIDR(row.unitPrice),
              className: "text-right tabular-nums",
            },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Related Receipts</SectionTitle>
        <SimpleTable
          rows={relatedReceipts}
          getRowKey={(row) => row.id}
          emptyMessage="No receipts yet."
          columns={[
            { key: "number", header: "Receipt No.", cell: (row) => row.number },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: "invoice",
              header: "Invoice No.",
              cell: (row) => row.invoiceNumber ?? "-",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function RentalDetail({ order }: { order: RentalOrder }) {
  const events = useCollection("events")
  const vendorDeposits = useCollection("vendorDeposits")
  const vendors = useCollection("vendors")
  const getVendorById = (id: string) => vendors.find((vendor) => vendor.id === id)
  const vendor = getVendorById(order.vendorId)
  const event = events.find((item) => item.id === order.eventId)
  const deposit = vendorDeposits.find(
    (item) => item.rentalOrderId === order.id
  )

  return (
    <div className="flex flex-col gap-4 mt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-poppins text-2xl">{order.number}</h1>
          <HeaderMeta
            rows={[
              {
                key: "info",
                icon: CalendarDays,
                children: (
                  <>
                    Rental period{" "}
                    <span className="font-medium text-foreground">
                      {formatDate(order.startDate)} – {formatDate(order.endDate)}
                    </span>
                  </>
                ),
              },
            ]}
          />
        </div>
        <div className="flex items-center gap-2">
          {order.status !== "returned" && <RentalReturnSheet rentalId={order.id} />}
          <Link
            href="/purchasing?tabs=rentals"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Return
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Rental Period"
          value={`${formatDate(order.startDate)} – ${formatDate(order.endDate)}`}
          icon={Truck}
        />
        <StatCard
          title="Total Rental"
          value={formatIDR(order.total)}
          description={`${order.lines.length} item`}
          icon={Wallet}
        />
        <StatCard
          title="Vendor Deposits"
          value={formatIDR(order.deposit)}
          description={
            <StatusBadge
              status={deposit ? deposit.status : order.depositStatus}
            />
          }
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Rental Items</SectionTitle>
        <SimpleTable
          rows={order.lines}
          getRowKey={(row) => row.id}
          columns={[
            { key: "description", header: "Description", cell: (row) => row.description },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => `${row.qty} ${row.unit}`,
              className: "text-right tabular-nums",
            },
            {
              key: "unitPrice",
              header: "Unit Price",
              cell: (row) => formatIDR(row.unitPrice),
              className: "text-right tabular-nums",
            },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <Alert variant="info">
        <Info />
        <AlertTitle>Return Condition</AlertTitle>
        <AlertDescription>
          {order.returnCondition
            ? `Return condition: ${order.returnCondition}${order.returnDate ? ` pada ${formatDate(order.returnDate)}` : ""}${order.depositDeduction ? ` · potongan deposit ${formatIDR(order.depositDeduction)}` : ""}. ${order.returnNotes ?? ""}`
            : "Items have not been returned yet. Record the return, condition, and deposit settlement when they come back."}
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function VendorDetail({ vendor }: { vendor: Vendor }) {
  const purchaseOrders = useCollection("purchaseOrders")
  const receipts = useCollection("receipts")
  const rentalOrders = useCollection("rentalOrders")
  const vendorBills = useCollection("vendorBills")
  const vendorDeposits = useCollection("vendorDeposits")
  const vendors = useCollection("vendors")
  const orders = purchaseOrders.filter((order) => order.vendorId === vendor.id)
  const vendorReceipts = receipts.filter(
    (receipt) => receipt.vendorId === vendor.id
  )
  const rentals = rentalOrders.filter((order) => order.vendorId === vendor.id)
  const bills = vendorBills.filter((bill) => bill.vendorId === vendor.id)
  const deposits = vendorDeposits.filter(
    (deposit) => deposit.vendorId === vendor.id
  )
  const outstanding = bills.reduce(
    (total, bill) => total + (bill.amount - bill.paidAmount),
    0
  )

  return (
    <div className="flex flex-col gap-4 mt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-poppins text-2xl">
            {vendor.code} - {vendor.name}
          </h1>
          <HeaderMeta
            rows={[
              {
                key: "info",
                icon: MapPin,
                children: (
                <>
                  {formatLabel(vendor.category)} · {vendor.address}
                </>
              ),
              },
            ]}
          />
        </div>
        <Link
          href="/purchasing?tabs=vendors"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft />
          Return
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard title="Orders" value={orders.length} icon={ShoppingCart} />
        <StatCard title="Receipts" value={vendorReceipts.length} icon={Receipt} />
        <StatCard title="Rental" value={rentals.length} icon={Truck} />
        <StatCard
          title="Open Payables"
          value={formatIDR(outstanding)}
          description={`${deposits.length} vendor deposits`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Purchase Orders</SectionTitle>
        <SimpleTable
          rows={orders}
          getRowKey={(row) => row.id}
          emptyMessage="No orders yet."
          columns={[
            {
              key: "number",
              header: "PO Number",
              cell: (row) => (
                <Link
                  href={`/purchasing/orders/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            { key: "type", header: "Type", cell: (row) => row.type },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Rental</SectionTitle>
        <SimpleTable
          rows={rentals}
          getRowKey={(row) => row.id}
          emptyMessage="No rentals yet."
          columns={[
            {
              key: "number",
              header: "Rental No.",
              cell: (row) => (
                <Link
                  href={`/purchasing/rentals/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "event", header: "Event", cell: (row) => row.eventId },
            {
              key: "total",
              header: "Total",
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Vendor Bills</SectionTitle>
        <SimpleTable
          rows={bills}
          getRowKey={(row) => row.id}
          emptyMessage="No bills yet."
          columns={[
            { key: "number", header: "Bill No.", cell: (row) => row.number },
            { key: "date", header: "Date", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Amount",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Paid",
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>
    </div>
  )
}
