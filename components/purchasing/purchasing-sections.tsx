import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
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

import { RentalReturnSheet } from "@/components/forms/forms"
import { HeaderMeta } from "@/components/common/header-meta"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { events } from "@/lib/dummy-data/events"
import { vendorBills, vendorDeposits } from "@/lib/dummy-data/finance"
import { getVendorById } from "@/lib/dummy-data/master"
import {
  purchaseOrders,
  receipts,
  rentalOrders,
} from "@/lib/dummy-data/purchasing"
import type {
  PurchaseOrder,
  RentalOrder,
  Vendor,
} from "@/lib/dummy-data/types"
import { formatLabel, formatCompactIDR, formatDate, formatIDR } from "@/lib/format"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { StatusBadge } from "@/components/common/status-badge"

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

export function PurchasingOverviewSection() {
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Pesanan"
          value={purchaseOrders.length}
          description={`${openOrders.length} masih berjalan`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Penerimaan Belum Ditagih"
          value={formatCompactIDR(
            accruedReceipts.reduce((total, item) => total + item.total, 0)
          )}
          description={`${accruedReceipts.length} dokumen akrual`}
          icon={Receipt}
        />
        <StatCard
          title="Rental Aktif"
          value={activeRentals.length}
          description="Belum kembali / berjalan"
          icon={Truck}
        />
        <StatCard
          title="Deposit Vendor Terbuka"
          value={formatCompactIDR(
            heldDeposits.reduce((total, item) => total + item.amount, 0)
          )}
          description={`${heldDeposits.length} deposit ditahan`}
          icon={Wallet}
        />
      </div>

      {accruedReceipts.length > 0 && (
        <Alert>
          <Receipt />
          <AlertTitle>Penerimaan belum ditagih (akrual)</AlertTitle>
          <AlertDescription>
            {accruedReceipts
              .map(
                (receipt) =>
                  `${receipt.number} — ${getVendorById(receipt.vendorId)?.name ?? receipt.vendorId} (${formatIDR(receipt.total)})`
              )
              .join(", ")}
            . Kewajiban dicatat sebagai beban akrual sampai faktur vendor masuk.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>Pesanan Terbaru</SectionTitle>
        <SimpleTable
          rows={purchaseOrders}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "number",
              header: "No. Pesanan",
              cell: (row) => (
                <Link
                  href={`/purchasing/orders/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "vendor",
              header: "Vendor",
              cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
            },
            {
              key: "type",
              header: "Tipe",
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
        <SectionTitle>Rental Aktif</SectionTitle>
        <SimpleTable
          rows={activeRentals}
          getRowKey={(row) => row.id}
          emptyMessage="Tidak ada rental aktif."
          columns={[
            {
              key: "number",
              header: "No. Rental",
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
              header: "Periode",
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
    <div className="flex flex-col gap-4 mt-16">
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
            Kembali
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Pesanan"
          value={formatIDR(order.total)}
          description={`${order.lines.length} baris`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Sudah Diterima"
          value={
            relatedReceipts.length > 0
              ? formatIDR(
                  relatedReceipts.reduce((total, item) => total + item.total, 0)
                )
              : "Belum ada"
          }
          description={`${relatedReceipts.length} dokumen penerimaan`}
          icon={Receipt}
        />
        <StatCard
          title="Status Tagihan"
          value={
            relatedBills.length === 0
              ? "Belum ditagih"
              : relatedBills.every((bill) => bill.status === "paid")
                ? "Lunas"
                : "Terbuka"
          }
          description={`${relatedBills.length} tagihan vendor terkait`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Baris Pesanan</SectionTitle>
        <SimpleTable
          rows={order.lines}
          getRowKey={(row) => row.id}
          columns={[
            { key: "description", header: "Deskripsi", cell: (row) => row.description },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => `${row.qty} ${row.unit}`,
              className: "text-right tabular-nums",
            },
            {
              key: "unitPrice",
              header: "Harga Satuan",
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
        <SectionTitle>Penerimaan Terkait</SectionTitle>
        <SimpleTable
          rows={relatedReceipts}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada penerimaan."
          columns={[
            { key: "number", header: "No. Penerimaan", cell: (row) => row.number },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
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
              header: "No. Faktur",
              cell: (row) => row.invoiceNumber ?? "—",
            },
          ]}
        />
      </div>
    </div>
  )
}

export function RentalDetail({ order }: { order: RentalOrder }) {
  const vendor = getVendorById(order.vendorId)
  const event = events.find((item) => item.id === order.eventId)
  const deposit = vendorDeposits.find(
    (item) => item.rentalOrderId === order.id
  )

  return (
    <div className="flex flex-col gap-4 mt-16">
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
          <RentalReturnSheet />
          <Link
            href="/purchasing?tabs=rentals"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft />
            Kembali
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Periode Rental"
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
          title="Deposit Vendor"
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
        <SectionTitle>Item Rental</SectionTitle>
        <SimpleTable
          rows={order.lines}
          getRowKey={(row) => row.id}
          columns={[
            { key: "description", header: "Deskripsi", cell: (row) => row.description },
            {
              key: "qty",
              header: "Qty",
              cell: (row) => `${row.qty} ${row.unit}`,
              className: "text-right tabular-nums",
            },
            {
              key: "unitPrice",
              header: "Harga Satuan",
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

      <Alert>
        <AlertTitle>Kondisi pengembalian</AlertTitle>
        <AlertDescription>
          {order.returnCondition
            ? `Kondisi kembali: ${order.returnCondition}. ${order.returnNotes ?? ""}`
            : "Barang belum dikembalikan. Catat retur, kondisi, dan penyelesaian deposit saat barang kembali."}
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function VendorDetail({ vendor }: { vendor: Vendor }) {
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
    <div className="flex flex-col gap-4 mt-16">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-poppins text-2xl">
            {vendor.code} — {vendor.name}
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
          Kembali
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard title="Pesanan" value={orders.length} icon={ShoppingCart} />
        <StatCard title="Penerimaan" value={vendorReceipts.length} icon={Receipt} />
        <StatCard title="Rental" value={rentals.length} icon={Truck} />
        <StatCard
          title="Utang Terbuka"
          value={formatIDR(outstanding)}
          description={`${deposits.length} deposit vendor`}
          icon={Wallet}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Pesanan Pembelian</SectionTitle>
        <SimpleTable
          rows={orders}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada pesanan."
          columns={[
            {
              key: "number",
              header: "No. Pesanan",
              cell: (row) => (
                <Link
                  href={`/purchasing/orders/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "type", header: "Tipe", cell: (row) => row.type },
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
          emptyMessage="Belum ada rental."
          columns={[
            {
              key: "number",
              header: "No. Rental",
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
        <SectionTitle>Tagihan Vendor</SectionTitle>
        <SimpleTable
          rows={bills}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada tagihan."
          columns={[
            { key: "number", header: "No. Tagihan", cell: (row) => row.number },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "paid",
              header: "Dibayar",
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
