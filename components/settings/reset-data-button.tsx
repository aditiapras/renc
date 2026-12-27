"use client"

import { RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { resetStore } from "@/lib/store"

export function ResetDataButton() {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        if (window.confirm("Hapus semua data yang tersimpan di browser ini? Tindakan ini tidak bisa dibatalkan.")) {
          resetStore()
        }
      }}
    >
      <RotateCcw />
      Reset Data
    </Button>
  )
}
