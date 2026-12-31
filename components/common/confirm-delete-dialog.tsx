"use client"

import * as React from "react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function ConfirmDeleteDialog({
  trigger,
  title,
  description,
  confirmLabel,
  disabled = false,
  onBeforeOpen,
  onConfirm,
}: {
  trigger: React.ReactNode
  title?: string
  description?: string
  confirmLabel?: string
  disabled?: boolean
  /** Dicecek sebelum dialog dibuka. Kembalikan false untuk menolak membuka dialog. */
  onBeforeOpen?: () => boolean
  onConfirm: () => void
}) {
  const t = useTranslations("common")
  const [open, setOpen] = React.useState(false)
  const resolvedTitle = title ?? t("confirmDelete.title")
  const resolvedDescription = description ?? t("confirmDelete.description")
  const resolvedConfirmLabel = confirmLabel ?? t("confirmDelete.confirm")

  return (
    <>
      <span
        className="contents"
        onClick={() => {
          if (disabled) return
          if (onBeforeOpen && !onBeforeOpen()) return
          setOpen(true)
        }}
      >
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{resolvedTitle}</DialogTitle>
            <DialogDescription>{resolvedDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t("form.cancel")}
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                onConfirm()
                setOpen(false)
              }}
            >
              {resolvedConfirmLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
