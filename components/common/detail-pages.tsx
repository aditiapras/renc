"use client"

import { PlaceholderPage } from "@/components/common/placeholder-page"
import { AssetDetailView } from "@/components/assets/assets-sections"
import { JournalDetail } from "@/components/finance/finance-sections"
import { PurchaseOrderDetail, RentalDetail, VendorDetail } from "@/components/purchasing/purchasing-sections"
import { prepareDb } from "@/lib/derive"
import { useCollection, useDb } from "@/lib/store"

function notFound(label: string, id: string) {
  return (
    <PlaceholderPage
      title={`${label} ${id.toUpperCase()} not found`}
      description={`${label} dengan kode tersebut belum ada.`}
    />
  )
}

export function PurchaseOrderPage({ id }: { id: string }) {
  const orders = useCollection("purchaseOrders")
  const order = orders.find((item) => item.id === id || item.number === id)
  return order ? <PurchaseOrderDetail order={order} /> : notFound("Order", id)
}

export function RentalPage({ id }: { id: string }) {
  const rentals = useCollection("rentalOrders")
  const order = rentals.find((item) => item.id === id || item.number === id)
  return order ? <RentalDetail order={order} /> : notFound("Rental", id)
}

export function VendorPage({ id }: { id: string }) {
  const vendors = useCollection("vendors")
  const normalized = id.toLowerCase()
  const vendor = vendors.find(
    (item) => item.id === id || item.code.toLowerCase() === normalized
  )
  return vendor ? <VendorDetail vendor={vendor} /> : notFound("Vendor", id)
}

export function JournalPage({ id }: { id: string }) {
  const db = useDb()
  const journals = prepareDb(db).journalEntries
  const journal = journals.find(
    (item) => item.id === id || item.number.toLowerCase() === id.toLowerCase()
  )
  return journal ? <JournalDetail journal={journal} /> : notFound("Journal", id)
}

export function AssetPage({ id }: { id: string }) {
  const assets = useCollection("assets")
  const normalized = id.toLowerCase()
  const asset = assets.find(
    (item) => item.id === id || item.code.toLowerCase() === normalized
  )
  return asset ? <AssetDetailView asset={asset} /> : notFound("Asset", id)
}
