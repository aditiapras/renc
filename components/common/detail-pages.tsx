"use client"

import { useTranslations } from "next-intl"

import { PlaceholderPage } from "@/components/common/placeholder-page"
import { AssetDetailView } from "@/components/assets/assets-sections"
import { JournalDetail } from "@/components/finance/finance-sections"
import { PurchaseOrderDetail, RentalDetail, VendorDetail } from "@/components/purchasing/purchasing-sections"
import {
  useAssetsState,
  useJournalEntriesState,
  usePurchaseOrdersState,
  useRentalOrdersState,
  useVendorsState,
} from "@/lib/convex-data"

/** Route param kadang tiba masih ter-encode (mis. id auto:receipt:...). */
function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

type DetailT = ReturnType<typeof useTranslations<"common.detailPage">>

function notFound(t: DetailT, labelKey: string, id: string) {
  return (
    <PlaceholderPage
      title={t("notFoundTitle", {
        label: t(`notFoundLabels.${labelKey}`),
        code: id.toUpperCase(),
      })}
      description={t("notFoundDescription", { label: t(`notFoundLabels.${labelKey}`) })}
    />
  )
}

function loadingPage(t: DetailT, labelKey: string) {
  return (
    <PlaceholderPage
      title={t("loading", { label: t(`labels.${labelKey}`) })}
      description={t("loadingDescription")}
    />
  )
}

export function PurchaseOrderPage({ id: rawId }: { id: string }) {
  const t = useTranslations("common.detailPage")
  const id = safeDecode(rawId)
  const { rows: orders, loading } = usePurchaseOrdersState()
  const order = orders.find((item) => item.id === id || item.number === id)
  if (loading) return loadingPage(t, "order")
  return order ? <PurchaseOrderDetail order={order} /> : notFound(t, "order", id)
}

export function RentalPage({ id: rawId }: { id: string }) {
  const t = useTranslations("common.detailPage")
  const id = safeDecode(rawId)
  const { rows: rentals, loading } = useRentalOrdersState()
  const order = rentals.find((item) => item.id === id || item.number === id)
  if (loading) return loadingPage(t, "rental")
  return order ? <RentalDetail order={order} /> : notFound(t, "rental", id)
}

export function VendorPage({ id: rawId }: { id: string }) {
  const t = useTranslations("common.detailPage")
  const id = safeDecode(rawId)
  const { rows: vendors, loading } = useVendorsState()
  const normalized = id.toLowerCase()
  const vendor = vendors.find(
    (item) => item.id === id || item.code.toLowerCase() === normalized
  )
  if (loading) return loadingPage(t, "vendor")
  return vendor ? <VendorDetail vendor={vendor} /> : notFound(t, "vendor", id)
}

export function JournalPage({ id: rawId }: { id: string }) {
  const t = useTranslations("common.detailPage")
  const id = safeDecode(rawId)
  const { rows: journals, loading } = useJournalEntriesState()
  const journal = journals.find(
    (item) => item.id === id || item.number.toLowerCase() === id.toLowerCase()
  )
  if (loading) return loadingPage(t, "journal")
  return journal ? <JournalDetail journal={journal} /> : notFound(t, "journal", id)
}

export function AssetPage({ id: rawId }: { id: string }) {
  const t = useTranslations("common.detailPage")
  const id = safeDecode(rawId)
  const { rows: assets, loading } = useAssetsState()
  const normalized = id.toLowerCase()
  const asset = assets.find(
    (item) => item.id === id || item.code.toLowerCase() === normalized
  )
  if (loading) return loadingPage(t, "asset")
  return asset ? <AssetDetailView asset={asset} /> : notFound(t, "asset", id)
}
