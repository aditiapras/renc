"use client"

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

function notFound(label: string, id: string) {
  return (
    <PlaceholderPage
      title={`${label} ${id.toUpperCase()} not found`}
      description={`${label} dengan kode tersebut belum ada.`}
    />
  )
}

function loadingPage(label: string) {
  return (
    <PlaceholderPage
      title={`Memuat ${label}...`}
      description="Mengambil data dari server."
    />
  )
}

export function PurchaseOrderPage({ id: rawId }: { id: string }) {
  const id = safeDecode(rawId)
  const { rows: orders, loading } = usePurchaseOrdersState()
  const order = orders.find((item) => item.id === id || item.number === id)
  if (loading) return loadingPage("order")
  return order ? <PurchaseOrderDetail order={order} /> : notFound("Order", id)
}

export function RentalPage({ id: rawId }: { id: string }) {
  const id = safeDecode(rawId)
  const { rows: rentals, loading } = useRentalOrdersState()
  const order = rentals.find((item) => item.id === id || item.number === id)
  if (loading) return loadingPage("rental")
  return order ? <RentalDetail order={order} /> : notFound("Rental", id)
}

export function VendorPage({ id: rawId }: { id: string }) {
  const id = safeDecode(rawId)
  const { rows: vendors, loading } = useVendorsState()
  const normalized = id.toLowerCase()
  const vendor = vendors.find(
    (item) => item.id === id || item.code.toLowerCase() === normalized
  )
  if (loading) return loadingPage("vendor")
  return vendor ? <VendorDetail vendor={vendor} /> : notFound("Vendor", id)
}

export function JournalPage({ id: rawId }: { id: string }) {
  const id = safeDecode(rawId)
  const { rows: journals, loading } = useJournalEntriesState()
  const journal = journals.find(
    (item) => item.id === id || item.number.toLowerCase() === id.toLowerCase()
  )
  if (loading) return loadingPage("jurnal")
  return journal ? <JournalDetail journal={journal} /> : notFound("Journal", id)
}

export function AssetPage({ id: rawId }: { id: string }) {
  const id = safeDecode(rawId)
  const { rows: assets, loading } = useAssetsState()
  const normalized = id.toLowerCase()
  const asset = assets.find(
    (item) => item.id === id || item.code.toLowerCase() === normalized
  )
  if (loading) return loadingPage("aset")
  return asset ? <AssetDetailView asset={asset} /> : notFound("Asset", id)
}
