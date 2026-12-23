"use client"

import * as React from "react"
import Link from "next/link"
import { useQueryState } from "nuqs"
import {
  ArrowRight,
  Banknote,
  Boxes,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Info,
  Package,
  PiggyBank,
  Plus,
  Receipt,
  Scale,
  TrendingUp,
  TriangleAlert,
  Truck,
  Wallet,
} from "lucide-react"
import { ChevronRight } from "@keyline-icons/react"
import { cn } from "cn"

import { EventList } from "@/components/dashboard/event-list"
import { FinanceList } from "@/components/dashboard/finance-list"
import { EventFormSheet, TransactionFormSheet } from "@/components/forms/forms"
import { PageHeader } from "@/components/common/page-header"
import { useRole } from "@/components/layout/role-provider"
import { StatCard } from "@/components/common/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { assetReservations } from "@/lib/dummy-data/assets"
import { getVendorById } from "@/lib/dummy-data/master"
import { rentalOrders } from "@/lib/dummy-data/purchasing"
import {
  getAssetSummary,
  getDashboardSummary,
  getInventorySummary,
  getPayableSummary,
  getReceivableSummary,
} from "@/lib/dummy-data/reports"
import { formatCompactIDR, formatQty } from "@/lib/format"

function DashboardTabs() {
  const [tab, setTab] = useQueryState("tabs", { defaultValue: "events" })
  const { role } = useRole()
  const summary = getDashboardSummary()
  const inventory = getInventorySummary()
  const assets = getAssetSummary()
  const receivable = getReceivableSummary("2026-08-31")
  const payable = getPayableSummary("2026-08-31")

  const canViewFinance = role !== "warehouse"
  const readOnly = role === "auditor"
  const openPayableTotal = payable.openBillTotal + payable.accruedTotal
  const openBalanceTotal =
    receivable.openInvoiceTotal + openPayableTotal
  const conflictReservation = assetReservations.find(
    (reservation) => reservation.conflict
  )
  const activeRental = rentalOrders.find((order) => order.status === "active")
  const pageAction =
    tab === "events" ? (
      <EventFormSheet />
    ) : tab === "finance" ? (
      <TransactionFormSheet />
    ) : (
      <Button render={<Link href="/inventory?tabs=items" />}>
        <Package />
        Kelola Inventory
      </Button>
    )

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Dashboard"
        description="Ringkasan operasional event, keuangan, dan inventory bisnis dekorasi."
        actions={pageAction}
      />
      {readOnly && (
        <Alert>
          <Info />
          <AlertTitle>Mode baca-saja</AlertTitle>
          <AlertDescription>
            Peran Pembaca/Auditor hanya dapat melihat data tanpa mengubah
            transaksi atau menjalankan aksi.
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={(value) => void setTab(value)}>
        <TabsList variant="muted">
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="finance">Finance</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="mt-2">
          <div
            className={cn(
              "grid auto-rows-min gap-4",
              canViewFinance ? "md:grid-cols-4" : "md:grid-cols-3"
            )}
          >
            <StatCard
              title="Total Event"
              value={summary.events.totalEvents}
              description={`${summary.events.activeEvents} event aktif`}
              icon={CalendarDays}
            />
            <StatCard
              title="Event Aktif"
              value={summary.events.activeEvents}
              description="Belum selesai / dibatalkan"
              icon={CalendarCheck}
            />
            <StatCard
              title="Nilai Kontrak"
              value={formatCompactIDR(summary.events.totalContractValue)}
              description="Seluruh event terdaftar"
              icon={Wallet}
            />
            {canViewFinance && (
              <StatCard
                title="Laba Kotor"
                value={formatCompactIDR(summary.events.grossProfit)}
                description={`Margin ${summary.events.margin}`}
                icon={TrendingUp}
              />
            )}
          </div>

          <Link
            href="/events?tabs=events"
            className="group mt-4 flex w-fit items-center"
          >
            <p className="text-base font-medium tracking-tighter">
              Event Terbaru
            </p>
            <ChevronRight className="size-4 group-hover:ml-1" />
          </Link>
          <EventList
            hideFinancials={!canViewFinance}
            readOnly={readOnly}
          />
        </TabsContent>

        <TabsContent value="finance" className="mt-2">
          {!canViewFinance ? (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>Akses keuangan dibatasi</AlertTitle>
              <AlertDescription>
                Peran Gudang / Lapangan tidak dapat melihat posisi kas,
                pendapatan, HPP, atau angka rekening.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <div className="grid auto-rows-min gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                  title="Posisi Kas Total"
                  value={formatCompactIDR(summary.finance.cashBalance)}
                  description="Saldo per 31 Jul 2026"
                  icon={Banknote}
                />
                <StatCard
                  title="Pendapatan Diakui"
                  value={formatCompactIDR(
                    summary.finance.profitLoss.revenue
                  )}
                  description="Diakui periode Juli 2026"
                  icon={Wallet}
                />
                <StatCard
                  title="HPP"
                  value={formatCompactIDR(summary.finance.profitLoss.cogs)}
                  description="Biaya langsung event"
                  icon={Receipt}
                />
                <StatCard
                  title="Laba Kotor"
                  value={formatCompactIDR(
                    summary.finance.profitLoss.grossProfit
                  )}
                  description={`Margin ${summary.finance.profitLoss.margin}`}
                  icon={TrendingUp}
                />
                <StatCard
                  title="Piutang & Utang Terbuka"
                  value={formatCompactIDR(openBalanceTotal)}
                  description={`Piutang ${formatCompactIDR(receivable.openInvoiceTotal)} · Utang ${formatCompactIDR(openPayableTotal)}`}
                  icon={Scale}
                />
                <StatCard
                  title="DP Pelanggan"
                  value={formatCompactIDR(receivable.openDepositTotal)}
                  description={`${receivable.openDeposits.length} DP belum diterapkan`}
                  icon={PiggyBank}
                />
              </div>

              <Link
                href="/finance?tabs=transactions"
                className="group mt-4 flex w-fit items-center"
              >
                <p className="text-base font-medium tracking-tighter">
                  Transaksi Terbaru
                </p>
                <ChevronRight className="size-4 group-hover:ml-1" />
              </Link>
              <FinanceList readOnly={readOnly} />
            </>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="mt-2">
          <div className="grid auto-rows-min gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              title="Nilai Persediaan"
              value={formatCompactIDR(inventory.totalValue)}
              description={`${inventory.totalSku} SKU terdaftar`}
              icon={Package}
            />
            <StatCard
              title="Stok di Bawah Minimum"
              value={inventory.lowStockCount}
              description="SKU perlu restock"
              icon={TriangleAlert}
            />
            <StatCard
              title="Aset Sedang Keluar"
              value={assets.assetsOut}
              description={`${assets.activeReservations} reservasi aktif`}
              icon={Boxes}
            />
            <StatCard
              title="Bentrok Reservasi"
              value={assets.conflictReservations}
              description="Jadwal aset tumpang tindih"
              icon={CalendarDays}
            />
            <StatCard
              title="Rental Belum Kembali"
              value={assets.activeRentals}
              description="Order rental masih berjalan"
              icon={Truck}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">Stok Menipis</p>
                <Link
                  href="/inventory?tabs=items"
                  className={cn(
                    buttonVariants({ variant: "ghost" })
                  )}
                >
                  Kelola
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <div className="mt-2 flex flex-col">
                {inventory.lowStockItems.map(({ item, qtyScaled }) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 border-b py-2.5 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.sku} · {item.category}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatQty(qtyScaled, item.baseUnit)} / min{" "}
                        {formatQty(item.minStockScaled, item.baseUnit)}
                      </span>
                      <Badge variant="secondary-amber">
                        Di bawah minimum
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {conflictReservation && (
                <Alert variant="destructive">
                  <TriangleAlert />
                  <AlertTitle>Bentrok reservasi aset</AlertTitle>
                  <AlertDescription>
                    {conflictReservation.notes}{" "}
                    <Link
                      href="/assets?tabs=reservations"
                      className="underline underline-offset-4"
                    >
                      Lihat reservasi
                    </Link>
                  </AlertDescription>
                </Alert>
              )}

              {activeRental && (
                <Alert>
                  <Truck />
                  <AlertTitle>Rental belum kembali</AlertTitle>
                  <AlertDescription>
                    {activeRental.number} —{" "}
                    {getVendorById(activeRental.vendorId)?.name ?? "Vendor"} ·
                    deposit{" "}
                    {formatCompactIDR(activeRental.deposit)}.{" "}
                    <Link
                      href="/purchasing?tabs=rentals"
                      className="underline underline-offset-4"
                    >
                      Lihat rental
                    </Link>
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex flex-wrap gap-2">
                <Link
                  href="/inventory?tabs=movements"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Mutasi Stok
                </Link>
                <Link
                  href="/assets?tabs=list"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Daftar Aset
                </Link>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export function DashboardContent() {
  return (
    <div className="flex flex-1 flex-col gap-4 mt-16">
      <React.Suspense fallback={null}>
        <DashboardTabs />
      </React.Suspense>
    </div>
  )
}
