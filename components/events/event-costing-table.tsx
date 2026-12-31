"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import {
  CheckCircle2,
  Clock,
  FileText,
  Receipt,
  Tag,
  Type,
  Wallet,
} from "lucide-react"

import {
  EditableCurrencyCell,
  EditableSelectCell,
  EditableStatusCell,
  EditableTable,
  EditableTextCell,
  type EditableTableColumn,
} from "@/components/common/editable-table"
import type { BudgetLine } from "@/lib/dummy-data/types"
import { useCostCategories } from "@/lib/convex-data"

type CostingRow = BudgetLine & {
  status: "draft" | "pdp" | "hpp"
}

type CostingTableProps = {
  rows: BudgetLine[]
  recognized?: boolean
  onRowsChange?: (rows: BudgetLine[]) => void
}

function costingColumns(
  categoryOptions: { label: string; value: string }[],
  t: (key: string) => string,
  costingStatusOptions: {
    label: string
    value: string
    variant: "outline-slate" | "secondary-amber" | "secondary-emerald"
    icon: React.ReactNode
  }[]
): EditableTableColumn<CostingRow>[] {
  return [
    {
      id: "category",
      header: t("category"),
      icon: Tag,
      width: "w-48",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.categoryId}
          onValueChange={(value) => update({ categoryId: value })}
          options={categoryOptions}
          placeholder={t("selectCategory")}
        />
      ),
    },
    {
      id: "description",
      header: t("description"),
      icon: Type,
      width: "w-56",
      cell: (row, update) => (
        <EditableTextCell
          value={row.description}
          onChange={(value) => update({ description: value })}
        />
      ),
    },
    {
      id: "budget",
      header: t("budget"),
      icon: Wallet,
      width: "w-36",
      align: "right",
      cell: (row, update) => (
        <EditableCurrencyCell
          value={row.baselineAmount}
          onChange={(value) => update({ baselineAmount: value })}
        />
      ),
    },
    {
      id: "actual",
      header: t("actual"),
      icon: Receipt,
      width: "w-36",
      align: "right",
      cell: (row, update) => (
        <EditableCurrencyCell
          value={row.actualAmount}
          onChange={(value) => update({ actualAmount: value })}
        />
      ),
    },
    {
      id: "status",
      header: t("costStatus"),
      icon: CheckCircle2,
      width: "w-32",
      cell: (row, update) => (
        <EditableStatusCell
          value={row.status}
          onValueChange={(value) =>
            update({ status: value as CostingRow["status"] })
          }
          options={costingStatusOptions}
          placeholder={t("selectStatus")}
        />
      ),
    },
  ]
}

export function EventCostingTable({
  rows,
  recognized = false,
  onRowsChange,
}: CostingTableProps) {
  const costCategories = useCostCategories()
  const t = useTranslations("events.costing")
  const categoryOptions = costCategories.map((category) => ({
    label: category.name,
    value: category.id,
  }))
  const costingStatusOptions = [
    {
      label: t("statusDraftLabel"),
      value: "draft",
      variant: "outline-slate" as const,
      icon: <FileText className="size-3" />,
    },
    {
      label: t("statusPdpLabel"),
      value: "pdp",
      variant: "secondary-amber" as const,
      icon: <Clock className="size-3" />,
    },
    {
      label: t("statusHppLabel"),
      value: "hpp",
      variant: "secondary-emerald" as const,
      icon: <CheckCircle2 className="size-3" />,
    },
  ]
  const initialRows = React.useMemo<CostingRow[]>(
    () =>
      rows.map((row) => ({
        ...row,
        status:
          row.actualAmount === 0
            ? "draft"
            : recognized
              ? "hpp"
              : "pdp",
      })),
    [rows, recognized]
  )

  return (
    <EditableTable
      rows={initialRows}
      getRowId={(row) => row.id}
      columns={costingColumns(categoryOptions, (key) => t(key), costingStatusOptions)}
      onRowsChange={(next) =>
        onRowsChange?.(
          next.map(
            ({ id, categoryId, description, baselineAmount, revisedAmount, actualAmount }) => ({
              id,
              categoryId,
              description,
              baselineAmount,
              revisedAmount,
              actualAmount,
            })
          )
        )
      }
      title={t("tableTitle")}
      minWidth="1000px"
      addLabel={t("addItem")}
      deleteLabel={(row) => row.description || t("deleteFallback")}
      createRow={() => ({
        id: `bl${Date.now()}`,
        categoryId: costCategories[0]?.id ?? "",
        description: "",
        baselineAmount: 0,
        revisedAmount: 0,
        actualAmount: 0,
        status: "draft" as const,
      })}
    />
  )
}
