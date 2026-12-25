"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { assets } from "@/lib/dummy-data/assets"
import { journalEntries } from "@/lib/dummy-data/finance"
import { consumableItems } from "@/lib/dummy-data/inventory"
import { events } from "@/lib/dummy-data/events"
import { vendors } from "@/lib/dummy-data/master"
import { purchaseOrders, rentalOrders } from "@/lib/dummy-data/purchasing"

const segmentLabels: Record<string, string> = {
  dashboard: "Dashboard",
  events: "Event",
  customers: "Customers",
  inventory: "Inventory",
  items: "Items",
  movements: "Stock Movements",
  opname: "Stock Count",
  warehouse: "Warehouse / Field",
  purchasing: "Purchasing & Vendors",
  orders: "Orders",
  receipts: "Receipts",
  rentals: "Rentals",
  vendors: "Vendors",
  finance: "Finance",
  transactions: "Transactions",
  receivables: "Receivables & DP",
  payables: "Payables & Deposits",
  reconciliation: "Reconciliation",
  journals: "Journals",
  periods: "Periods",
  assets: "Assets",
  reservations: "Reservations",
  maintenance: "Maintenance",
  depreciation: "Depreciation",
  "cost-recovery": "Cost Recovery",
  reports: "Reports",
  balances: "Aging",
  "profit-loss": "Profit & Loss",
  "balance-sheet": "Balance Sheet",
  "cash-flow": "Cash Flow",
  settings: "Settings",
  users: "Users",
  accounts: "Accounts & Ledger",
  master: "Master Data",
  audit: "Audit Trail",
}

const tabLabels: Record<string, Record<string, string>> = {
  dashboard: {
    events: "Events",
    finance: "Finance",
    inventory: "Inventory",
  },
  events: {
    events: "All Events",
    customers: "Customers",
    contract: "Contract & Terms",
    budget: "Budget",
    items: "Items & Rentals",
    costing: "Actuals & COGS",
    billing: "Invoices & Payments",
    history: "History",
  },
  inventory: {
    overview: "Overview",
    items: "Items (SKU)",
    movements: "Stock Movements",
    opname: "Stock Count",
    warehouse: "Warehouse / Field",
  },
  purchasing: {
    overview: "Overview",
    orders: "Orders",
    receipts: "Receipts",
    rentals: "Rentals",
    vendors: "Vendors",
  },
  finance: {
    overview: "Overview",
    transactions: "Transactions",
    receivables: "Receivables & DP",
    payables: "Payables & Deposits",
    reconciliation: "Reconciliation",
    journals: "Journals",
    periods: "Periods",
  },
  assets: {
    list: "Asset List",
    reservations: "Reservations",
    maintenance: "Maintenance",
    depreciation: "Depreciation",
    "cost-recovery": "Cost Recovery",
    overview: "Overview",
    usage: "Usage",
  },
  reports: {
    events: "By Event",
    inventory: "Inventory",
    balances: "Aging",
    "profit-loss": "Profit & Loss",
    "balance-sheet": "Balance Sheet",
    "cash-flow": "Cash Flow",
    assets: "Assets & Recovery",
  },
  settings: {
    general: "General & Policies",
    users: "Users & Roles",
    accounts: "Accounts & Ledger",
    master: "Master Data",
    audit: "Audit Trail",
  },
}

const defaultTabs: Record<string, string> = {
  dashboard: "events",
  events: "events",
  inventory: "overview",
  purchasing: "overview",
  finance: "overview",
  assets: "list",
  reports: "events",
  settings: "general",
}

const segmentTabRedirects: Record<string, string> = {
  "/inventory/items": "/inventory?tabs=items",
  "/purchasing/orders": "/purchasing?tabs=orders",
  "/purchasing/rentals": "/purchasing?tabs=rentals",
  "/purchasing/vendors": "/purchasing?tabs=vendors",
  "/finance/journals": "/finance?tabs=journals",
}

function getDetailLabel(segments: string[]): string | undefined {
  const [root, second, third] = segments

  if (root === "events" && segments.length === 2) {
    const eventKey = second.endsWith("-v2") ? second.slice(0, -3) : second
    const event = events.find(
      (item) => item.id === eventKey || item.code === eventKey
    )
    return event ? `${event.code} - ${event.customerName}` : undefined
  }

  if (root === "inventory" && second === "items" && third) {
    const item = consumableItems.find(
      (entry) => entry.id === third || entry.sku === third
    )
    return item ? `${item.sku} - ${item.name}` : undefined
  }

  if (root === "purchasing" && second === "orders" && third) {
    const order = purchaseOrders.find(
      (item) => item.id === third || item.number === third
    )
    return order?.number
  }

  if (root === "purchasing" && second === "rentals" && third) {
    const order = rentalOrders.find(
      (item) => item.id === third || item.number === third
    )
    return order?.number
  }

  if (root === "purchasing" && second === "vendors" && third) {
    const vendor = vendors.find(
      (item) => item.id === third || item.code === third
    )
    return vendor ? `${vendor.code} - ${vendor.name}` : undefined
  }

  if (root === "finance" && second === "journals" && third) {
    const journal = journalEntries.find(
      (item) => item.id === third || item.number === third
    )
    return journal?.number
  }

  if (root === "assets" && segments.length === 2) {
    const asset = assets.find(
      (item) => item.id === second || item.code === second
    )
    return asset ? `${asset.code} - ${asset.name}` : undefined
  }

  return undefined
}

type Crumb = {
  label: string
  href?: string
}

export function AppBreadcrumb() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const segments = pathname.split("/").filter(Boolean)
  const activeTab = searchParams.get("tabs")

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

  const root = segments[0]
  const crumbs: Crumb[] = []

  if (segments.length === 1) {
    const pageLabel = segmentLabels[root] ?? root.toUpperCase()
    crumbs.push({ label: pageLabel, href: `/${root}` })

    const pageTabs = tabLabels[root]
    const pageDefaultTab = defaultTabs[root]
    if (pageTabs && pageDefaultTab) {
      const resolvedTab =
        activeTab && pageTabs[activeTab] ? activeTab : pageDefaultTab
      crumbs.push({ label: pageTabs[resolvedTab] })
    }
  } else {
    segments.forEach((segment, index) => {
      const rawHref = `/${segments.slice(0, index + 1).join("/")}`
      const href = segmentTabRedirects[rawHref] ?? rawHref
      const isLast = index === segments.length - 1

      if (isLast) {
        const detailLabel = getDetailLabel(segments)
        const pageTabs = tabLabels[root]
        const tabLabel = activeTab ? pageTabs?.[activeTab] : undefined

        if (detailLabel) {
          crumbs.push({
            label: detailLabel,
            href: tabLabel ? rawHref : undefined,
          })
        } else {
          crumbs.push({
            label: segmentLabels[segment] ?? segment.toUpperCase(),
            href: tabLabel ? rawHref : undefined,
          })
        }

        if (tabLabel) {
          crumbs.push({ label: tabLabel })
        }
      } else {
        crumbs.push({
          label: segmentLabels[segment] ?? segment.toUpperCase(),
          href,
        })
      }
    })
  }

  return (
    <Breadcrumb className="tracking-tight font-medium">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <React.Fragment key={`${crumb.label}-${index}`}>
              {index > 0 && (
                <BreadcrumbSeparator className="hidden md:block" />
              )}
              <BreadcrumbItem
                className={
                  index < crumbs.length - 2 ? "hidden md:block" : undefined
                }
              >
                {isLast || !crumb.href ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>
                    {crumb.label}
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
