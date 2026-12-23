import { AssetDetailView } from "@/components/assets/assets-sections"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { assets, getAssetById } from "@/lib/dummy-data/assets"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const normalized = id.toLowerCase()
  const asset =
    getAssetById(id) ??
    getAssetById(normalized) ??
    assets.find((item) => item.code.toLowerCase() === normalized)

  if (!asset) {
    return (
      <PlaceholderPage
        title={`Aset ${id.toUpperCase()} tidak ditemukan`}
        description="Data aset tidak tersedia pada dummy data."
      />
    )
  }

  return <AssetDetailView asset={asset} />
}
