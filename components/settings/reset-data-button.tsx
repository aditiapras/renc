"use client"

import { RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"

import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog"
import { Button } from "@/components/ui/button"

export function ResetDataButton() {
  const t = useTranslations("settings.forms.reset")
  return (
    <ConfirmDeleteDialog
      trigger={
        <Button type="button" variant="outline">
          <RotateCcw />
          {t("trigger")}
        </Button>
      }
      title={t("title")}
      description={t("description")}
      confirmLabel={t("confirm")}
      onConfirm={() => {
        window.alert(t("alert"))
      }}
    />
  )
}
