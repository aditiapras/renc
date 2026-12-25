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
        title={`Journal ${id.toUpperCase()} not found`}
        description="Journal data is not available in the dummy data."
      />
    )
  }

  return <JournalDetail journal={journal} />
}
