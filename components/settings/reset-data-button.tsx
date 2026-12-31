"use client"

import { RotateCcw } from "lucide-react"

import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog"
import { Button } from "@/components/ui/button"

export function ResetDataButton() {
  return (
    <ConfirmDeleteDialog
      trigger={
        <Button type="button" variant="outline">
          <RotateCcw />
          Reset Data
        </Button>
      }
      title="Reset data tidak tersedia dari sini"
      description="Data aplikasi sekarang tersimpan di backend Convex. Reset seluruh data tidak lagi dilakukan dari browser; gunakan dashboard Convex atau minta tim backend bila memang perlu mengosongkan data."
      confirmLabel="Mengerti"
      onConfirm={() => {
        window.alert("Data tersimpan di Convex. Reset dari browser sudah dinonaktifkan.")
      }}
    />
  )
}
