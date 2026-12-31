"use client"

import { Download } from "lucide-react"

import { SectionAction } from "@/components/common/section-header"
import { downloadCsv } from "@/components/common/export-csv"
import { buildAuditRows } from "@/components/settings/settings-sections"
import { useDb } from "@/lib/convex-data"

export function AuditTrailExportButton() {
  const db = useDb()
  return (
    <SectionAction
      icon={Download}
      onClick={() => {
        const rows = buildAuditRows(db)
        downloadCsv("audit-trail.csv", [
          ["Tanggal", "Aktor", "Modul", "Aksi", "Deskripsi"],
          ...rows.map((row) => [
            row.date,
            row.actor,
            row.module,
            row.action,
            row.description,
          ]),
        ])
      }}
    >
      Export Audit Trail
    </SectionAction>
  )
}
