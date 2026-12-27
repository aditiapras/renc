import { RentalPage } from "@/components/common/detail-pages"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <RentalPage id={id} />
}
