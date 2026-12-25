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
  const isV2 = id.endsWith("-v2")
  const eventId = isV2 ? id.slice(0, -3) : id
  const event = getEventById(eventId)

  if (!event) {
    return (
      <PlaceholderPage
        title={`Event ${eventId.toUpperCase()} not found`}
        description="Event data with that code is not available in the dummy data."
      />
    )
  }

  return <EventDetailView event={event} variant={isV2 ? "v2" : "default"} />
}
