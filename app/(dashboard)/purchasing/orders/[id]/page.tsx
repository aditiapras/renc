import { PurchaseOrderPage } from "@/components/common/detail-pages"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PurchaseOrderPage id={id} />
}
