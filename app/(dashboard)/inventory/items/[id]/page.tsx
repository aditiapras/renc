import { InventoryItemDetail } from "@/components/inventory/inventory-sections"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { consumableItems } from "@/lib/dummy-data/inventory"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const normalized = id.toLowerCase()
  const item = consumableItems.find(
    (entry) =>
      entry.id.toLowerCase() === normalized ||
      entry.sku.toLowerCase() === normalized
  )

  if (!item) {
    return (
      <PlaceholderPage
        title={`Barang ${id.toUpperCase()} tidak ditemukan`}
        description="Data SKU dengan kode tersebut tidak tersedia pada dummy data."
      />
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4 mt-16">
      <InventoryItemDetail item={item} />
    </div>
  )
}
