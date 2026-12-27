"use client"

import { EventDetailView } from "@/components/events/event-detail"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { useCollection } from "@/lib/store"

export function EventDetailPage({ id }: { id: string }) {
  const events = useCollection("events")
  const isV2 = id.endsWith("-v2")
  const eventId = isV2 ? id.slice(0, -3) : id
  const event = events.find((item) => item.id === eventId)

  if (!event) {
    return (
      <PlaceholderPage
        title={`Event ${eventId.toUpperCase()} not found`}
        description="Event dengan kode tersebut belum ada. Buat event lewat menu Event."
      />
    )
  }

  return <EventDetailView event={event} variant={isV2 ? "v2" : "default"} />
}
