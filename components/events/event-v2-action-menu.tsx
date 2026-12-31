"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { MoreHorizontal, Pencil } from "lucide-react"

import {
  EventFormSheet,
  runStageAction,
  stageActionsFor,
  type StageKey,
} from "@/components/forms/forms"
import { SchemaFormDialog } from "@/components/forms/schema-form"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useEvents } from "@/lib/convex-data"

type ActionKey = "edit" | StageKey

export function EventV2ActionMenu({
  eventId,
  initialValues,
}: {
  eventId: string
  initialValues: Record<string, string>
}) {
  const events = useEvents()
  const t = useTranslations("events")
  const tStage = useTranslations("events.stage")
  const tStageDialog = useTranslations("events.forms.stageDialog")
  const event = events.find((item) => item.id === eventId)
  const stageDialogs = stageActionsFor(event)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [active, setActive] = React.useState<ActionKey | null>(null)

  const openAction = (key: ActionKey) => {
    setMenuOpen(false)
    window.setTimeout(() => setActive(key), 0)
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("detail.actionMenuAria")}
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-fit">
          <DropdownMenuItem onClick={() => openAction("edit")}>
            <Pencil />
            {t("detail.editEvent")}
          </DropdownMenuItem>
          {stageDialogs.map((dialog) => {
            const Icon = dialog.icon
            return (
              <DropdownMenuItem
                key={dialog.key}
                onClick={() => openAction(dialog.key)}
              >
                <Icon />
                {tStage(`${dialog.key}.label`)}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <EventFormSheet
        recordId={eventId}
        open={active === "edit"}
        onOpenChange={(open) => {
          if (!open) setActive(null)
        }}
        initialValues={initialValues}
      />

      {stageDialogs.map((dialog) => (
        <SchemaFormDialog
          key={dialog.key}
          open={active === dialog.key}
          onOpenChange={(open) => {
            if (!open) setActive(null)
          }}
          title={tStage(`${dialog.key}.title`)}
          description={tStage(`${dialog.key}.description`)}
          fields={[
            {
              name: "note",
              label: tStageDialog("note"),
              type: "textarea",
              placeholder: tStageDialog("notePlaceholder"),
            },
            ...(dialog.key === "complete" || dialog.key === "cancel"
              ? [
                  {
                    name: "actionDate",
                    label: tStageDialog("actionDate"),
                    type: "date" as const,
                    required: true,
                    defaultValue: event?.eventDate,
                  },
                ]
              : []),
          ]}
          submitLabel={tStageDialog("confirm")}
          onSubmit={(values) =>
            runStageAction(dialog.key, eventId, values.note ?? "", values.actionDate || undefined)
          }
        />
      ))}
    </>
  )
}
