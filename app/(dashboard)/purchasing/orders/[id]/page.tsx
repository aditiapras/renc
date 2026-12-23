import { PurchaseOrderDetail } from "@/components/purchasing/purchasing-sections"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { getPurchaseOrderById } from "@/lib/dummy-data/purchasing"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const order = getPurchaseOrderById(id)

  if (!order) {
    return (
      <PlaceholderPage
        title={`Pesanan ${id.toUpperCase()} tidak ditemukan`}
        description="Data pesanan pembelian tidak tersedia pada dummy data."
      />
    )
  }

  return <PurchaseOrderDetail order={order} />
}
