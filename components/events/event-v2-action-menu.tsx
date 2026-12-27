"use client"

import * as React from "react"
import {
  CheckCircle2,
  Lock,
  MoreHorizontal,
  Pencil,
  XCircle,
} from "lucide-react"

import { EventFormSheet, runStageAction, type StageKey } from "@/components/forms/forms"
import { SchemaFormDialog } from "@/components/forms/schema-form"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type ActionKey = "edit" | StageKey

const stageDialogs: Array<{
  key: StageKey
  label: string
  title: string
  description: string
  icon: React.ElementType
}> = [
  {
    key: "confirm",
    label: "Confirm Contract",
    title: "Confirm Contract",
    description:
      "Selling price and cost target will be locked as the contract version.",
    icon: CheckCircle2,
  },
  {
    key: "complete",
    label: "Complete Service",
    title: "Complete Service",
    description:
      "Revenue is recognized and WIP moves to COGS under policy.",
    icon: CheckCircle2,
  },
  {
    key: "closeReview",
    label: "Close Cost Review",
    title: "Close Cost Review",
    description:
      "Event costing is locked once cost review is complete.",
    icon: Lock,
  },
  {
    key: "cancel",
    label: "Cancel Event (DP Forfeited)",
    title: "Cancel Event (DP Forfeited)",
    description:
      "Reservations are released, the deposit is recognized as cancellation revenue, and forfeited WIP costs are expensed separately.",
    icon: XCircle,
  },
]

export function EventV2ActionMenu({
  eventId,
  initialValues,
}: {
  eventId: string
  initialValues: Record<string, string>
}) {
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
              aria-label="Menu aksi event"
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-fit">
          <DropdownMenuItem onClick={() => openAction("edit")}>
            <Pencil />
            Edit Event
          </DropdownMenuItem>
          {stageDialogs.map((dialog) => {
            const Icon = dialog.icon
            return (
              <DropdownMenuItem
                key={dialog.key}
                onClick={() => openAction(dialog.key)}
              >
                <Icon />
                {dialog.label}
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
          title={dialog.title}
          description={dialog.description}
          fields={[
            {
              name: "note",
              label: "Notes",
              type: "textarea",
              placeholder: "Action note (optional)",
            },
          ]}
          submitLabel="Confirm"
          onSubmit={(values) => runStageAction(dialog.key, eventId, values.note ?? "")}
        />
      ))}
    </>
  )
}
