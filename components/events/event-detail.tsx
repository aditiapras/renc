import Link from "next/link"
import {
  ArrowLeft,
  Banknote,
  Boxes,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Download,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Users,
  Wallet,
  XCircle,
} from "lucide-react"

import { Tag, Calendar } from "@keyline-icons/react/two-tone"

import {
  BudgetLineFormSheet,
  ContractFormSheet,
  DirectCostFormSheet,
  EventFormSheet,
  EventStageActions,
  PaymentFormDialog,
  RequirementFormSheet,
} from "@/components/forms/forms"
import { PageActionButton } from "@/components/common/page-action"
import { SimpleTable } from "@/components/common/simple-table"
import { Timeline } from "@/components/common/timeline"
import { StatusBadge } from "@/components/common/status-badge"
import { TabbedPage } from "@/components/common/tabbed-page"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { assetReservations, assetUsages, assets } from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import {
  cashTransactions,
  customerDeposits,
  customerInvoices,
  journalEntries,
} from "@/lib/dummy-data/finance"
import { inventoryMovements } from "@/lib/dummy-data/inventory"
import { costCategories, getCustomerById, getVendorById } from "@/lib/dummy-data/master"
import { rentalOrders } from "@/lib/dummy-data/purchasing"
import type { EventRecord } from "@/lib/dummy-data/types"
import {
  formatCompactIDR,
  formatDate,
  formatIDR,
  formatMargin,
  formatQty,
  QTY_SCALE,
} from "@/lib/format"
import { cn } from "cn"
import { getBadgeVariant } from "@/components/common/badge-variants"
import { formatLabel } from "@/lib/format"

function InfoStat({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string
  value: React.ReactNode
  description?: string
  icon?: React.ElementType
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border p-4">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-poppins text-xl leading-tight">{value}</p>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {Icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </div>
      )}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>
}

export function EventDetailView({ event }: { event: EventRecord }) {
  const customer = getCustomerById(event.customerId)
  const latestContract =
    event.contractVersions[event.contractVersions.length - 1]
  const totalDiscount = event.contractVersions.reduce(
    (total, version) => total + version.discount,
    0
  )
  const baselineTotal = event.budgetLines.reduce(
    (total, line) => total + line.baselineAmount,
    0
  )
  const revisedTotal = event.budgetLines.reduce(
    (total, line) => total + line.revisedAmount,
    0
  )
  const actualTotal = event.budgetLines.reduce(
    (total, line) => total + line.actualAmount,
    0
  )

  const eventReservations = assetReservations.filter(
    (reservation) => reservation.eventId === event.id
  )
  const eventUsages = assetUsages.filter((usage) => usage.eventId === event.id)
  const eventMovements = inventoryMovements.filter(
    (movement) => movement.eventId === event.id
  )
  const eventRentals = rentalOrders.filter((order) => order.eventId === event.id)
  const eventInvoices = customerInvoices.filter(
    (invoice) => invoice.eventId === event.id
  )
  const eventDeposits = customerDeposits.filter(
    (deposit) => deposit.eventId === event.id
  )
  const eventCash = cashTransactions.filter(
    (transaction) => transaction.eventId === event.id
  )
  const eventJournals = journalEntries.filter(
    (journal) => journal.eventId === event.id
  )

  const outstandingInvoice = eventInvoices.reduce(
    (total, invoice) => total + (invoice.amount - invoice.paidAmount),
    0
  )
  const cashIn = eventCash
    .filter((transaction) => transaction.type === "receipt")
    .reduce((total, transaction) => total + transaction.amount, 0)
  const depositReceived =
    eventDeposits.reduce((total, deposit) => total + deposit.amount, 0) ||
    event.dpReceived

  const categoryName = (categoryId: string) =>
    costCategories.find((category) => category.id === categoryId)?.name ??
    categoryId

  const assetName = (assetId: string) =>
    assets.find((asset) => asset.id === assetId)?.name ?? assetId

  const contractTab = (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <InfoStat
          label="Nilai Kontrak"
          value={formatIDR(event.contractValue)}
          icon={Wallet}
        />
        <InfoStat
          label="Total Diskon"
          value={formatIDR(totalDiscount)}
          icon={Banknote}
        />
        <InfoStat
          label="Nilai Neto"
          value={formatIDR(latestContract?.netValue ?? event.contractValue)}
          description={`Versi kontrak terakhir: ${latestContract?.version ?? 1}`}
          icon={Banknote}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Riwayat Versi Kontrak</SectionTitle>
        <SimpleTable
          rows={event.contractVersions}
          getRowKey={(row) => row.id}
          columns={[
            { key: "version", header: "Versi", cell: (row) => `v${row.version}` },
            {
              key: "date",
              header: "Tanggal",
              cell: (row) => formatDate(row.date),
            },
            {
              key: "original",
              header: "Nilai Asli",
              cell: (row) => formatIDR(row.originalValue),
              className: "text-right tabular-nums",
            },
            {
              key: "discount",
              header: "Diskon",
              cell: (row) => formatIDR(row.discount),
              className: "text-right tabular-nums",
            },
            {
              key: "net",
              header: "Neto",
              cell: (row) => formatIDR(row.netValue),
              className: "text-right tabular-nums",
            },
            { key: "notes", header: "Catatan", cell: (row) => row.notes },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Jadwal Termin Pembayaran</SectionTitle>
        <SimpleTable
          rows={event.paymentTerms}
          getRowKey={(row) => row.id}
          columns={[
            { key: "label", header: "Termin", cell: (row) => row.label },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            {
              key: "due",
              header: "Jatuh Tempo",
              cell: (row) => formatDate(row.dueDate),
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge dimension="payment" status={row.status} />
              ),
            },
          ]}
        />
      </div>

      <Alert>
        <AlertTitle>Kebijakan pembatalan</AlertTitle>
        <AlertDescription>
          DP hangus dan tidak ada refund. Jika event dibatalkan, DP yang sudah
          diterima diakui sebagai pendapatan pembatalan, sedangkan biaya PDP
          yang terlanjur keluar dibebankan terpisah.
        </AlertDescription>
      </Alert>
    </div>
  )

  const budgetTab = (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <InfoStat label="Baseline" value={formatCompactIDR(baselineTotal)} />
        <InfoStat label="Revisi" value={formatCompactIDR(revisedTotal)} />
        <InfoStat label="Realisasi" value={formatCompactIDR(actualTotal)} />
        <InfoStat
          label="Selisih (Aktual - Baseline)"
          value={formatCompactIDR(actualTotal - baselineTotal)}
          description={
            actualTotal > baselineTotal ? "Melebihi anggaran" : "Sesuai anggaran"
          }
        />
      </div>
      <SimpleTable
        rows={event.budgetLines}
        getRowKey={(row) => row.id}
        columns={[
          {
            key: "category",
            header: "Kategori",
            cell: (row) => categoryName(row.categoryId),
          },
          {
            key: "description",
            header: "Deskripsi",
            cell: (row) => row.description,
          },
          {
            key: "baseline",
            header: "Baseline",
            cell: (row) => formatIDR(row.baselineAmount),
            className: "text-right tabular-nums",
          },
          {
            key: "revised",
            header: "Revisi",
            cell: (row) => formatIDR(row.revisedAmount),
            className: "text-right tabular-nums",
          },
          {
            key: "actual",
            header: "Realisasi",
            cell: (row) => formatIDR(row.actualAmount),
            className: "text-right tabular-nums",
          },
          {
            key: "variance",
            header: "Variance",
            cell: (row) => {
              const variance = row.actualAmount - row.baselineAmount
              return (
                <span
                  className={cn(
                    "tabular-nums",
                    variance > 0 ? "text-red-600" : "text-emerald-600"
                  )}
                >
                  {variance > 0 ? "+" : ""}
                  {formatIDR(variance)}
                </span>
              )
            },
            className: "text-right",
          },
        ]}
      />
    </div>
  )

  const itemsTab = (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <SectionTitle>Kebutuhan & Realisasi</SectionTitle>
        <SimpleTable
          rows={event.requirements}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "type",
              header: "Tipe",
              cell: (row) => <Badge variant="secondary-indigo">{formatLabel(row.type)}</Badge>,
            },
            { key: "name", header: "Nama", cell: (row) => row.name },
            {
              key: "planned",
              header: "Rencana",
              cell: (row) => row.plannedQty,
              className: "text-right tabular-nums",
            },
            {
              key: "actual",
              header: "Aktual",
              cell: (row) => row.actualQty,
              className: "text-right tabular-nums",
            },
            { key: "unit", header: "Satuan", cell: (row) => row.unit },
            {
              key: "unitCost",
              header: "Harga Satuan",
              cell: (row) =>
                row.unitCost ? formatIDR(row.unitCost) : "—",
              className: "text-right tabular-nums",
            },
          ]}
        />
      </div>

      {eventReservations.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Reservasi & Pemakaian Aset</SectionTitle>
          <SimpleTable
            rows={eventReservations}
            getRowKey={(row) => row.id}
            columns={[
              {
                key: "asset",
                header: "Aset",
                cell: (row) => assetName(row.assetId),
              },
              {
                key: "period",
                header: "Periode",
                cell: (row) =>
                  `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
              },
              {
                key: "qty",
                header: "Qty",
                cell: (row) => row.qty,
                className: "text-right tabular-nums",
              },
              {
                key: "status",
                header: "Status",
                cell: (row) => (
                  <StatusBadge
                    status={row.conflict ? "conflict" : row.status}
                  />
                ),
              },
            ]}
          />
          {eventUsages.length > 0 && (
            <SimpleTable
              rows={eventUsages}
              getRowKey={(row) => row.id}
              columns={[
                {
                  key: "asset",
                  header: "Aset",
                  cell: (row) => assetName(row.assetId),
                },
                {
                  key: "out",
                  header: "Keluar",
                  cell: (row) => formatDate(row.outDate),
                },
                {
                  key: "return",
                  header: "Kembali",
                  cell: (row) =>
                    row.returnDate ? formatDate(row.returnDate) : "Belum kembali",
                },
                {
                  key: "condition",
                  header: "Kondisi",
                  cell: (row) =>
                    row.conditionOnReturn ? (
                      <StatusBadge status={row.conditionOnReturn} />
                    ) : (
                      "—"
                    ),
                },
              ]}
            />
          )}
        </div>
      )}

      {eventMovements.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Mutasi Consumables</SectionTitle>
          <SimpleTable
            rows={eventMovements}
            getRowKey={(row) => row.id}
            columns={[
              {
                key: "date",
                header: "Tanggal",
                cell: (row) => formatDate(row.date),
              },
              { key: "sku", header: "SKU", cell: (row) => row.sku },
              { key: "type", header: "Tipe", cell: (row) => row.type },
              {
                key: "qty",
                header: "Qty",
                cell: (row) => formatQty(row.qtyScaled, "unit"),
                className: "text-right tabular-nums",
              },
              {
                key: "value",
                header: "Nilai",
                cell: (row) => formatIDR(row.value),
                className: "text-right tabular-nums",
              },
              { key: "ref", header: "Referensi", cell: (row) => row.reference },
            ]}
          />
        </div>
      )}

      {eventRentals.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Rental Vendor</SectionTitle>
          <SimpleTable
            rows={eventRentals}
            getRowKey={(row) => row.id}
            columns={[
              { key: "number", header: "No. Rental", cell: (row) => row.number },
              {
                key: "vendor",
                header: "Vendor",
                cell: (row) => getVendorById(row.vendorId)?.name ?? row.vendorId,
              },
              {
                key: "period",
                header: "Periode",
                cell: (row) =>
                  `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`,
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
      )}
    </div>
  )

  const costingTab = (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <InfoStat label="Anggaran Baseline" value={formatCompactIDR(event.budgetBaseline)} />
        <InfoStat
          label="HPP Aktual"
          value={formatCompactIDR(event.actualHpp)}
          description={
            event.recognizedRevenue > 0 ? "Sudah diakui" : "Masih PDP/Draft"
          }
        />
        <InfoStat
          label="Pendapatan Diakui"
          value={formatCompactIDR(event.recognizedRevenue)}
        />
        <InfoStat
          label="Margin"
          value={
            event.recognizedRevenue > 0
              ? formatMargin(event.recognizedRevenue, event.actualHpp)
              : "—"
          }
          description={
            event.recognizedRevenue > 0
              ? formatCompactIDR(event.recognizedRevenue - event.actualHpp)
              : "Belum ada pendapatan diakui"
          }
        />
      </div>
      <Alert>
        <AlertTitle>Pemisahan biaya</AlertTitle>
        <AlertDescription>
          Biaya langsung yang memenuhi syarat ditampung sebagai PDP sebelum jasa
          selesai, lalu dipindahkan ke HPP saat jasa selesai. Biaya yang masih
          berupa anggaran/komitmen belum menjadi HPP aktual.
        </AlertDescription>
      </Alert>
      <div className="flex flex-col gap-2">
        <SectionTitle>Rincian Biaya Langsung</SectionTitle>
        <SimpleTable
          rows={event.budgetLines}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "category",
              header: "Kategori",
              cell: (row) => categoryName(row.categoryId),
            },
            {
              key: "description",
              header: "Deskripsi",
              cell: (row) => row.description,
            },
            {
              key: "baseline",
              header: "Anggaran",
              cell: (row) => formatIDR(row.baselineAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "actual",
              header: "Aktual",
              cell: (row) => formatIDR(row.actualAmount),
              className: "text-right tabular-nums",
            },
            {
              key: "status",
              header: "Status Biaya",
              cell: (row) =>
                event.recognizedRevenue > 0 ? "HPP" : "PDP / Draft",
            },
          ]}
        />
      </div>
    </div>
  )

  const billingTab = (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-5">
        <InfoStat label="Nilai Kontrak" value={formatCompactIDR(event.contractValue)} />
        <InfoStat
          label="DP Diterima (Liabilitas)"
          value={formatCompactIDR(depositReceived)}
        />
        <InfoStat
          label="Pendapatan Diakui"
          value={formatCompactIDR(event.recognizedRevenue)}
        />
        <InfoStat label="Piutang Buku Besar" value={formatCompactIDR(outstandingInvoice)} />
        <InfoStat label="Kas Masuk" value={formatCompactIDR(cashIn)} />
      </div>

      {eventInvoices.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Tagihan Pelanggan</SectionTitle>
          <SimpleTable
            rows={eventInvoices}
            getRowKey={(row) => row.id}
            columns={[
              { key: "number", header: "No. Invoice", cell: (row) => row.number },
              { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
              {
                key: "due",
                header: "Jatuh Tempo",
                cell: (row) => formatDate(row.dueDate),
              },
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
              {
                key: "status",
                header: "Status",
                cell: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </div>
      )}

      {eventDeposits.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Uang Muka (DP) Pelanggan</SectionTitle>
          <SimpleTable
            rows={eventDeposits}
            getRowKey={(row) => row.id}
            columns={[
              { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
              {
                key: "amount",
                header: "Nominal",
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
              {
                key: "applied",
                header: "Diterapkan",
                cell: (row) => formatIDR(row.appliedAmount),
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
      )}

      <div className="flex flex-col gap-2">
        <SectionTitle>Pembayaran Terkait Event</SectionTitle>
        <SimpleTable
          rows={eventCash}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada pembayaran tercatat."
          columns={[
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Deskripsi", cell: (row) => row.description },
            { key: "type", header: "Tipe", cell: (row) => row.type },
            {
              key: "amount",
              header: "Nominal",
              cell: (row) => formatIDR(row.amount),
              className: "text-right tabular-nums",
            },
            { key: "ref", header: "Referensi", cell: (row) => row.reference ?? "—" },
          ]}
        />
      </div>
    </div>
  )

  const historyTab = (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <SectionTitle>Timeline Aktivitas</SectionTitle>
        <Timeline
          className="rounded-lg border p-4"
          items={event.activities.map((activity, index) => {
            const title = activity.title.toLowerCase()
            const icon = title.includes("batal") ? (
              <XCircle />
            ) : title.includes("selesai") ? (
              <CheckCircle2 />
            ) : title.includes("dp") || title.includes("pelunasan") ? (
              <Banknote />
            ) : title.includes("pembelian") ? (
              <Boxes />
            ) : (
              <CircleDot />
            )
            return {
              id: activity.id,
              title: activity.title,
              description: activity.description,
              time: `${formatDate(activity.date)} · ${activity.actor}`,
              icon,
              tone:
                index === event.activities.length - 1 ? "outline" : "solid",
            }
          })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <SectionTitle>Jurnal Terkait</SectionTitle>
        <SimpleTable
          rows={eventJournals}
          getRowKey={(row) => row.id}
          emptyMessage="Belum ada jurnal terkait event."
          columns={[
            {
              key: "number",
              header: "No. Jurnal",
              cell: (row) => (
                <Link
                  href={`/finance/journals/${row.id}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {row.number}
                </Link>
              ),
            },
            { key: "date", header: "Tanggal", cell: (row) => formatDate(row.date) },
            { key: "desc", header: "Deskripsi", cell: (row) => row.description },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge dimension="posting" status={row.status} />
              ),
            },
          ]}
        />
      </div>
    </div>
  )

  return (
    <TabbedPage
      title={`${event.code} — ${event.customerName}`}
      defaultTab="contract"
      action={
        <Link
          href="/events?tabs=events"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft />
          Kembali
        </Link>
      }
      headerExtra={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <Calendar className="size-4 shrink-0" />
            <span>
              Event date{" "}
              <span className="font-medium text-foreground">
                {formatDate(event.eventDate)}
              </span>
            </span>
            <span>·</span>
            <span>
              Created by{" "}
              <span className="font-medium text-foreground">
                {event.activities[0]?.actor ?? "Admin Event"}
              </span>{" "}
              on{" "}
              <span className="font-medium text-foreground">
                {formatDate(event.activities[0]?.date ?? event.setupDate)}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <Tag className="size-4 shrink-0 text-muted-foreground" />
            <span className="text-muted-foreground">Status</span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Operational:</span>
                <StatusBadge
                  dimension="operational"
                  status={event.operationalStatus}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Cost Review:</span>
                <StatusBadge
                  dimension="costReview"
                  status={event.costReviewStatus}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Payment:</span>
                <StatusBadge dimension="payment" status={event.paymentStatus} />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Posting:</span>
                <StatusBadge dimension="posting" status={event.postingStatus} />
              </div>
            </div>
          </div>
        </div>
      }
      topContent={
        <div className="flex flex-wrap items-center gap-2 border-b pb-4">
          <EventFormSheet
            trigger={
              <Button variant="secondary">
                <Pencil />
                Edit Event
              </Button>
            }
            initialValues={{
              customerId: event.customerId,
              type: event.type,
              eventDate: event.eventDate,
              setupDate: event.setupDate,
              teardownDate: event.teardownDate,
              venue: event.venue,
              contractValue: String(event.contractValue),
              budgetBaseline: String(event.budgetBaseline),
              notes: event.notes ?? "",
            }}
          />
          <EventStageActions />
        </div>
      }
      tabs={[
        {
          value: "contract",
          label: "Kontrak & Termin",
          content: contractTab,
          action: <ContractFormSheet />,
        },
        {
          value: "budget",
          label: "Anggaran",
          content: budgetTab,
          action: <BudgetLineFormSheet />,
        },
        {
          value: "items",
          label: "Barang & Sewa",
          content: itemsTab,
          action: <RequirementFormSheet />,
        },
        {
          value: "costing",
          label: "Realisasi & HPP",
          content: costingTab,
          action: <DirectCostFormSheet />,
        },
        {
          value: "billing",
          label: "Tagihan & Pembayaran",
          content: billingTab,
          action: <PaymentFormDialog />,
        },
        {
          value: "history",
          label: "Riwayat",
          content: historyTab,
          action: (
            <PageActionButton icon={Download}>Ekspor Riwayat</PageActionButton>
          ),
        },
      ]}
    />
  )
}
