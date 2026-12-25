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
        title={`Vendor ${id.toUpperCase()} not found`}
        description="Vendor data is not available in the dummy data."
      />
    )
  }

  return <VendorDetail vendor={vendor} />
}
