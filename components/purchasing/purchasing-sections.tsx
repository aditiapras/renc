"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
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
import {
  useEvents,
  usePurchaseOrders,
  useReceipts,
  useRentalOrders,
  useVendors,
  useVendorBills,
  useVendorDeposits,
} from "@/lib/convex-data"
import type {
  PurchaseOrder,
  RentalOrder,
  Vendor,
} from "@/lib/dummy-data/types"
import { formatCompactIDR, formatDate, formatIDR } from "@/lib/format"
import { useConditionLabel, usePoTypeLabel, useVendorCategoryLabel } from "@/lib/i18n-labels"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { SectionAction } from "@/components/common/section-header"
import { StatusBadge } from "@/components/common/status-badge"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

function PurchasingSummaryStats() {
  const t = useTranslations("purchasing.overview.stats")
  const purchaseOrders = usePurchaseOrders()
  const receipts = useReceipts()
  const rentalOrders = useRentalOrders()
  const vendorDeposits = useVendorDeposits()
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
          <p className="text-sm font-medium">{t("totalOrders")}</p>
          <Badge variant="outline-slate">{t("poBadge", { count: purchaseOrders.length })}</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {purchaseOrders.length}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            {t("orders")}
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{t("inProgress")}</span>
            <span className="tabular-nums">
              {openOrders.length}/{purchaseOrders.length}
            </span>
          </div>
          <Progress
            value={openOrderPercent}
            className="[&_[data-slot=progress-indicator]]:bg-sky-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {t("unfinished", { count: openOrders.length })}{" "}
            <Link
              href="/purchasing?tabs=orders"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t("viewOrders")}
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">{t("unbilledReceipts")}</p>
          <Badge
            variant={accruedReceipts.length > 0 ? "secondary-amber" : "secondary-emerald"}
          >
            {t("documentsBadge", { count: accruedReceipts.length })}
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatIDR(accruedValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{t("accrualDocuments")}</span>
            <span className="tabular-nums">
              {accruedReceipts.length}/{receipts.length}
            </span>
          </div>
          <Progress
            value={accruedPercent}
            className="[&_[data-slot=progress-indicator]]:bg-amber-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {t("unbilledCount", { count: accruedReceipts.length })}{" "}
            <Link
              href="/purchasing?tabs=receipts"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t("viewReceipts")}
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">{t("activeRentals")}</p>
          <Badge variant="outline-slate">{t("rentalBadge", { count: rentalOrders.length })}</Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {activeRentals.length}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            {t("inProgressSubtitle")}
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{t("rentalInProgress")}</span>
            <span className="tabular-nums">
              {activeRentals.length}/{rentalOrders.length}
            </span>
          </div>
          <Progress
            value={activeRentalPercent}
            className="[&_[data-slot=progress-indicator]]:bg-violet-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {t("notReturned", { count: activeRentals.length })}{" "}
            <Link
              href="/purchasing?tabs=rentals"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t("viewRentals")}
            </Link>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">{t("openDeposits")}</p>
          <Badge
            variant={heldDeposits.length > 0 ? "secondary-rose" : "secondary-emerald"}
          >
            {t("heldBadge", { count: heldDeposits.length })}
          </Badge>
        </div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatIDR(heldDepositValue)}
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{t("heldDeposit")}</span>
            <span className="tabular-nums">
              {heldDeposits.length}/{vendorDeposits.length}
            </span>
          </div>
          <Progress
            value={heldDepositPercent}
            className="[&_[data-slot=progress-indicator]]:bg-rose-500 [&_[data-slot=progress-track]]:h-1.5"
          />
          <p className="text-xs text-muted-foreground">
            {t("heldCaption", { percent: heldDepositPercent })}{" "}
            <Link
              href="/purchasing?tabs=rentals"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {t("viewDeposits")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export function PurchasingOverviewSection() {
  const t = useTranslations("purchasing.overview")
  const poTypeLabel = usePoTypeLabel()
  const purchaseOrders = usePurchaseOrders()
  const receipts = useReceipts()
  const rentalOrders = useRentalOrders()
  const vendorBills = useVendorBills()
  const vendorDeposits = useVendorDeposits()
  const events = useEvents()
  const vendors = useVendors()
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
          <AlertTitle>{t("unbilledAlertTitle")}</AlertTitle>
          <AlertDescription>
            {t("unbilledAlertDescription", {
              list: accruedReceipts
                .map(
                  (receipt) =>
                    `${receipt.number} - ${getVendorById(receipt.vendorId)?.name ?? receipt.vendorId} (${formatIDR(receipt.total)})`
                )
                .join(", "),
            })}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("recentOrders")}</SectionTitle>
        <SimpleTable
          rows={purchaseOrders}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "number",
              header: t("columns.number"),
              cell: (row) => (
                <Link
                  href={`/purchasing/orders/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "type",
              header: t("columns.type"),
              cell: (row) => <Badge variant="secondary-indigo">{poTypeLabel(row.type)}</Badge>,
            },
            {
              key: "total",
              header: t("columns.total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("bills")}</SectionTitle>
        <SimpleTable
          rows={vendorBills}
          getRowKey={(row) => row.id}
          emptyMessage={t("billsEmpty")}
          columns={[
            { key: "number", header: t("columns.billNumber"), cell: (row) => row.number },
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => {
                const name = getVendorById(row.vendorId)?.name
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            {
              key: "event",
              header: t("columns.event"),
              cell: (row) => eventCode(row.eventId),
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "due",
              header: t("columns.dueDate"),
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: t("columns.paid"),
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("deposits")}</SectionTitle>
        <SimpleTable
          rows={vendorDeposits}
          getRowKey={(row) => row.id}
          emptyMessage={t("depositsEmpty")}
          columns={[
            {
              key: "vendor",
              header: t("columns.vendor"),
              cell: (row) => {
                const name = getVendorById(row.vendorId)?.name
                return name ? name : <span className="text-muted-foreground">-</span>
              },
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "rental",
              header: t("columns.rentalOrder"),
              cell: (row) => row.rentalOrderId ?? "-",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => <StatusBadge status={row.status} />,
            },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <VendorPaymentDialog
          trigger={<SectionAction icon={Wallet}>{t("recordVendorPayment")}</SectionAction>}
        />
        <VendorDepositDialog
          trigger={<SectionAction icon={Wallet}>{t("recordVendorDeposit")}</SectionAction>}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("activeRentals")}</SectionTitle>
        <SimpleTable
          rows={activeRentals}
          getRowKey={(row) => row.id}
          emptyMessage={t("activeRentalsEmpty")}
          columns={[
            {
              key: "number",
              header: t("columns.rentalNumber"),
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
              header: t("columns.vendor"),
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            { key: "event", header: t("columns.event"), cell: (row) => row.eventId },
            {
              key: "period",
              header: t("columns.period"),
              cell: (row) =>
                `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
            },
            {
              key: "deposit",
              header: t("columns.deposit"),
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
  const t = useTranslations("purchasing.orderDetail")
  const poTypeLabel = usePoTypeLabel()
  const receipts = useReceipts()
  const vendorBills = useVendorBills()
  const events = useEvents()
  const vendors = useVendors()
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
                    {t("orderedOnPrefix")}{" "}
                    <span className="font-medium text-foreground">
                      {formatDate(order.date)}
                    </span>{" "}
                    · {t("typeLabel")}{" "}
                    <span className="font-medium text-foreground">
                      {poTypeLabel(order.type)}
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
            {t("return")}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={t("totalOrders")}
          value={formatIDR(order.total)}
          description={t("lineCount", { count: order.lines.length })}
          icon={ShoppingCart}
        />
        <StatCard
          title={t("received")}
          value={
            relatedReceipts.length > 0
              ? formatIDR(
                  relatedReceipts.reduce((total, item) => total + item.total, 0)
                )
              : t("receivedNone")
          }
          description={t("receiptDocuments", { count: relatedReceipts.length })}
          icon={Receipt}
        />
        <StatCard
          title={t("billingStatus")}
          value={
            relatedBills.length === 0
              ? t("notBilledYet")
              : relatedBills.every((bill) => bill.status === "paid")
                ? t("paid")
                : t("open")
          }
          description={t("relatedBills", { count: relatedBills.length })}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("orderLines")}</SectionTitle>
        <SimpleTable
          rows={order.lines}
          getRowKey={(row) => row.id}
          columns={[
            { key: "description", header: t("columns.description"), cell: (row) => row.description },
            {
              key: "qty",
              header: t("columns.qty"),
              cell: (row) => `${row.qty} ${row.unit}`,
              className: "text-right tabular-nums",
            },
            {
              key: "unitPrice",
              header: t("columns.unitPrice"),
              cell: (row) => formatIDR(row.unitPrice),
              className: "text-right tabular-nums",
            },
            {
              key: "total",
              header: t("columns.total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("relatedReceipts")}</SectionTitle>
        <SimpleTable
          rows={relatedReceipts}
          getRowKey={(row) => row.id}
          emptyMessage={t("receiptsEmpty")}
          columns={[
            { key: "number", header: t("columns.number"), cell: (row) => row.number },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "total",
              header: t("columns.total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: "invoice",
              header: t("columns.invoice"),
              cell: (row) => row.invoiceNumber ?? "-",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function RentalDetail({ order }: { order: RentalOrder }) {
  const t = useTranslations("purchasing.rentalDetail")
  const conditionLabel = useConditionLabel()
  const events = useEvents()
  const vendorDeposits = useVendorDeposits()
  const vendors = useVendors()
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
                    {t("rentalPeriodPrefix")}{" "}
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
            {t("return")}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={t("periodTitle")}
          value={`${formatDate(order.startDate)} – ${formatDate(order.endDate)}`}
          icon={Truck}
        />
        <StatCard
          title={t("totalRental")}
          value={formatIDR(order.total)}
          description={t("itemCount", { count: order.lines.length })}
          icon={Wallet}
        />
        <StatCard
          title={t("vendorDeposits")}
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
        <SectionTitle>{t("rentalItems")}</SectionTitle>
        <SimpleTable
          rows={order.lines}
          getRowKey={(row) => row.id}
          columns={[
            { key: "description", header: t("columns.description"), cell: (row) => row.description },
            {
              key: "qty",
              header: t("columns.qty"),
              cell: (row) => `${row.qty} ${row.unit}`,
              className: "text-right tabular-nums",
            },
            {
              key: "unitPrice",
              header: t("columns.unitPrice"),
              cell: (row) => formatIDR(row.unitPrice),
              className: "text-right tabular-nums",
            },
            {
              key: "total",
              header: t("columns.total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      <Alert variant="info">
        <Info />
        <AlertTitle>{t("returnConditionTitle")}</AlertTitle>
        <AlertDescription>
          {order.returnCondition
            ? t("returnCondition", {
                condition: conditionLabel(order.returnCondition),
                date: order.returnDate ? t("returnDate", { date: formatDate(order.returnDate) }) : "",
                deduction: order.depositDeduction ? t("deduction", { amount: formatIDR(order.depositDeduction) }) : "",
                notes: order.returnNotes ?? "",
              })
            : t("notReturned")}
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function VendorDetail({ vendor }: { vendor: Vendor }) {
  const t = useTranslations("purchasing.vendorDetail")
  const vendorCategoryLabel = useVendorCategoryLabel()
  const poTypeLabel = usePoTypeLabel()
  const purchaseOrders = usePurchaseOrders()
  const receipts = useReceipts()
  const rentalOrders = useRentalOrders()
  const vendorBills = useVendorBills()
  const vendorDeposits = useVendorDeposits()
  const vendors = useVendors()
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
                  {vendorCategoryLabel(vendor.category)} · {vendor.address}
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
          {t("return")}
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard title={t("statOrders")} value={orders.length} icon={ShoppingCart} />
        <StatCard title={t("statReceipts")} value={vendorReceipts.length} icon={Receipt} />
        <StatCard title={t("statRental")} value={rentals.length} icon={Truck} />
        <StatCard
          title={t("openPayables")}
          value={formatIDR(outstanding)}
          description={t("vendorDeposits", { count: deposits.length })}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("purchaseOrders")}</SectionTitle>
        <SimpleTable
          rows={orders}
          getRowKey={(row) => row.id}
          emptyMessage={t("ordersEmpty")}
          columns={[
            {
              key: "number",
              header: t("columns.poNumber"),
              cell: (row) => (
                <Link
                  href={`/purchasing/orders/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            { key: "type", header: t("columns.type"), cell: (row) => poTypeLabel(row.type) },
            {
              key: "total",
              header: t("columns.total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: t("columns.status"), cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("rental")}</SectionTitle>
        <SimpleTable
          rows={rentals}
          getRowKey={(row) => row.id}
          emptyMessage={t("rentalsEmpty")}
          columns={[
            {
              key: "number",
              header: t("columns.rentalNumber"),
              cell: (row) => (
                <Link
                  href={`/purchasing/rentals/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "event", header: t("columns.event"), cell: (row) => row.eventId },
            {
              key: "total",
              header: t("columns.total"),
              cell: (row) => formatIDR(row.total),
              className: "text-right tabular-nums",
            },
            { key: "status", header: t("columns.status"), cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>{t("vendorBills")}</SectionTitle>
        <SimpleTable
          rows={bills}
          getRowKey={(row) => row.id}
          emptyMessage={t("billsEmpty")}
          columns={[
            { key: "number", header: t("columns.billNumber"), cell: (row) => row.number },
            { key: "date", header: t("columns.date"), cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: t("columns.amount"),
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: t("columns.paid"),
              cell: (row) => formatIDR(row.paidAmount),
              className: "text-right tabular-nums",
            },
            { key: "status", header: t("columns.status"), cell: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </div>
    </div>
  )
}
