"use client"

import { useTranslations } from "next-intl"

import { EventDetailView } from "@/components/events/event-detail"
import { PlaceholderPage } from "@/components/common/placeholder-page"
import { useEventsState } from "@/lib/convex-data"

export function EventDetailPage({ id }: { id: string }) {
  const t = useTranslations("events.detail")
  const { rows: events, loading } = useEventsState()
  const isV2 = id.endsWith("-v2")
  const eventId = isV2 ? id.slice(0, -3) : id
  const event = events.find((item) => item.id === eventId)

  if (loading) {
    return (
      <PlaceholderPage
        title={t("loadingTitle", { code: eventId.toUpperCase() })}
        description={t("loadingDescription")}
      />
    )
  }

  if (!event) {
    return (
      <PlaceholderPage
        title={t("notFoundTitle", { code: eventId.toUpperCase() })}
        description={t("notFoundDescription")}
      />
    )
  }

  return <EventDetailView event={event} variant={isV2 ? "v2" : "default"} />
}
