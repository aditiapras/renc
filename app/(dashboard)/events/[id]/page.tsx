import { EventDetailView } from "@/components/events/event-detail"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { getEventById } from "@/lib/dummy-data/events"

export const instant = false

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const event = getEventById(id)

  if (!event) {
    return (
      <PlaceholderPage
        title={`Event ${id.toUpperCase()} tidak ditemukan`}
        description="Data event dengan kode tersebut tidak tersedia pada dummy data."
      />
    )
  }

  return <EventDetailView event={event} />
}
