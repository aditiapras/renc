import { JournalDetail } from "@/components/finance/finance-sections"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { getJournalById } from "@/lib/dummy-data/finance"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const journal = getJournalById(id)

  if (!journal) {
    return (
      <PlaceholderPage
        title={`Jurnal ${id.toUpperCase()} tidak ditemukan`}
        description="Data jurnal tidak tersedia pada dummy data."
      />
    )
  }

  return <JournalDetail journal={journal} />
}
