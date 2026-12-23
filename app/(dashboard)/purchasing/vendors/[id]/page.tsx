import { VendorDetail } from "@/components/purchasing/purchasing-sections"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { getVendorById, vendors } from "@/lib/dummy-data/master"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const normalized = id.toLowerCase()
  const vendor =
    getVendorById(id) ??
    getVendorById(normalized) ??
    vendors.find((item) => item.code.toLowerCase() === normalized)

  if (!vendor) {
    return (
      <PlaceholderPage
        title={`Vendor ${id.toUpperCase()} tidak ditemukan`}
        description="Data vendor tidak tersedia pada dummy data."
      />
    )
  }

  return <VendorDetail vendor={vendor} />
}
