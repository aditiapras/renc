"use client"

import * as React from "react"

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
  title = "Hapus data ini?",
  description = "Data yang dihapus tidak bisa dikembalikan.",
  confirmLabel = "Hapus",
  disabled = false,
  onConfirm,
}: {
  trigger: React.ReactNode
  title?: string
  description?: string
  confirmLabel?: string
  disabled?: boolean
  onConfirm: () => void
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <span
        className="contents"
        onClick={() => {
          if (!disabled) setOpen(true)
        }}
      >
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <DialogClose render={<Button variant="outline" type="button" />}>
              Batal
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                onConfirm()
                setOpen(false)
              }}
            >
              {confirmLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
