"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const segmentLabels: Record<string, string> = {
  dashboard: "Dashboard",
  events: "Event",
  customers: "Pelanggan",
  inventory: "Inventory",
  items: "Barang",
  movements: "Mutasi Stok",
  opname: "Stok Opname",
  warehouse: "Gudang / Lapangan",
  purchasing: "Pembelian & Vendor",
  orders: "Pesanan",
  receipts: "Penerimaan",
  rentals: "Rental",
  vendors: "Vendor",
  finance: "Finance",
  transactions: "Transaksi",
  receivables: "Piutang & DP",
  payables: "Utang & Deposit",
  reconciliation: "Rekonsiliasi",
  journals: "Jurnal",
  periods: "Periode",
  assets: "Aset",
  reservations: "Reservasi",
  maintenance: "Perawatan",
  depreciation: "Penyusutan",
  "cost-recovery": "Cost Recovery",
  reports: "Laporan",
  balances: "Umur Saldo",
  "profit-loss": "Laba Rugi",
  "balance-sheet": "Posisi Keuangan",
  "cash-flow": "Arus Kas",
  settings: "Pengaturan",
  users: "Pengguna",
  accounts: "Rekening & Akun",
  master: "Master Data",
  audit: "Jejak Audit",
}

const segmentTabRedirects: Record<string, string> = {
  "/inventory/items": "/inventory?tabs=items",
  "/purchasing/orders": "/purchasing?tabs=orders",
  "/purchasing/rentals": "/purchasing?tabs=rentals",
  "/purchasing/vendors": "/purchasing?tabs=vendors",
  "/finance/journals": "/finance?tabs=journals",
}

export function AppBreadcrumb() {
  const pathname = usePathname()
  const segments = pathname.split("/").filter(Boolean)

  if (segments.length === 0) {
    return (
      <Breadcrumb className="tracking-tight font-medium">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>Dashboard</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    )
  }

  return (
    <Breadcrumb className="tracking-tight font-medium">
      <BreadcrumbList>
        {segments.map((segment, index) => {
          const rawHref = `/${segments.slice(0, index + 1).join("/")}`
          const href = segmentTabRedirects[rawHref] ?? rawHref
          const isLast = index === segments.length - 1
          const label = segmentLabels[segment] ?? segment.toUpperCase()

          return (
            <React.Fragment key={rawHref}>
              {index > 0 && (
                <BreadcrumbSeparator className="hidden md:block" />
              )}
              <BreadcrumbItem className={index < segments.length - 2 ? "hidden md:block" : undefined}>
                {isLast ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={href} />}>
                    {label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
