import { VendorPage } from "@/components/common/detail-pages"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <VendorPage id={id} />
}
