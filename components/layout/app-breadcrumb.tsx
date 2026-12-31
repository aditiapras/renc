"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { useDb } from "@/lib/convex-data"
import type { Db } from "@/lib/store"

const segmentLabels: Record<string, string> = {
  dashboard: "Dashboard",
  events: "Event",
  customers: "Customers",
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
    assets: "Assets",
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
  purchasing: "overview",
  finance: "overview",
  assets: "list",
  reports: "events",
  settings: "general",
}

const segmentTabRedirects: Record<string, string> = {
  "/purchasing/orders": "/purchasing?tabs=orders",
  "/purchasing/rentals": "/purchasing?tabs=rentals",
  "/purchasing/vendors": "/purchasing?tabs=vendors",
  "/finance/journals": "/finance?tabs=journals",
}

function getDetailLabel(db: Db, segments: string[]): string | undefined {
  const { assets, journalEntries, events, vendors, purchaseOrders, rentalOrders } = db
  const [root, second, third] = segments

  if (root === "events" && segments.length === 2) {
    const eventKey = second.endsWith("-v2") ? second.slice(0, -3) : second
    const event = events.find(
      (item) => item.id === eventKey || item.code === eventKey
    )
    return event ? `${event.code} - ${event.customerName}` : undefined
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
  const db = useDb()
  const t = useTranslations("breadcrumb")
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const segments = pathname.split("/").filter(Boolean)
  const activeTab = searchParams.get("tabs")

  const segmentLabel = (segment: string) =>
    t.has(`segments.${segment}`)
      ? t(`segments.${segment}`)
      : (segmentLabels[segment] ?? segment.toUpperCase())

  const tabLabel = (page: string, tab: string) =>
    t.has(`tabs.${page}.${tab}`)
      ? t(`tabs.${page}.${tab}`)
      : (tabLabels[page]?.[tab] ?? tab)

  if (segments.length === 0) {
    return (
      <Breadcrumb className="tracking-tight font-medium">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>{segmentLabel("dashboard")}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    )
  }

  const root = segments[0]
  const crumbs: Crumb[] = []

  if (segments.length === 1) {
    const pageLabel = segmentLabel(root)
    crumbs.push({ label: pageLabel, href: `/${root}` })

    const pageTabs = tabLabels[root]
    const pageDefaultTab = defaultTabs[root]
    if (pageTabs && pageDefaultTab) {
      const resolvedTab =
        activeTab && pageTabs[activeTab] ? activeTab : pageDefaultTab
      crumbs.push({ label: tabLabel(root, resolvedTab) })
    }
  } else {
    segments.forEach((segment, index) => {
      const rawHref = `/${segments.slice(0, index + 1).join("/")}`
      const href = segmentTabRedirects[rawHref] ?? rawHref
      const isLast = index === segments.length - 1

      if (isLast) {
        const detailLabel = getDetailLabel(db, segments)
        const pageTabs = tabLabels[root]
        const activeTabLabel = activeTab ? pageTabs?.[activeTab] : undefined

        if (detailLabel) {
          crumbs.push({
            label: detailLabel,
            href: activeTabLabel ? rawHref : undefined,
          })
        } else {
          crumbs.push({
            label: segmentLabel(segment),
            href: activeTabLabel ? rawHref : undefined,
          })
        }

        if (activeTabLabel) {
          crumbs.push({ label: tabLabel(root, activeTab ?? "") })
        }
      } else {
        crumbs.push({
          label: segmentLabel(segment),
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
