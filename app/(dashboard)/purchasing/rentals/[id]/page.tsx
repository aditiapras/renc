import { RentalDetail } from "@/components/purchasing/purchasing-sections"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { getRentalOrderById } from "@/lib/dummy-data/purchasing"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const order = getRentalOrderById(id)

  if (!order) {
    return (
      <PlaceholderPage
        title={`Rental ${id.toUpperCase()} tidak ditemukan`}
        description="Data rental tidak tersedia pada dummy data."
      />
    )
  }

  return <RentalDetail order={order} />
}
