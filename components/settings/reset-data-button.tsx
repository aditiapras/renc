"use client"

import { RotateCcw } from "lucide-react"

import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog"
import { Button } from "@/components/ui/button"
import { resetStore } from "@/lib/store"

export function ResetDataButton() {
  return (
    <ConfirmDeleteDialog
      trigger={
        <Button type="button" variant="outline">
          <RotateCcw />
          Reset Data
        </Button>
      }
      title="Reset semua data?"
      description="Semua data yang tersimpan di browser ini akan dihapus dan kembali ke kondisi awal. Tindakan ini tidak bisa dibatalkan."
      confirmLabel="Reset"
      onConfirm={resetStore}
    />
  )
}
