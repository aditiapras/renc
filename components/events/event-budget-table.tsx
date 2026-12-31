"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import {
  CheckCircle2,
  CircleDot,
  Clock,
  Pencil,
  Receipt,
  Tag,
  TrendingUp,
  TriangleAlert,
  Type,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import {
  EditableCurrencyCell,
  EditableSelectCell,
  EditableTable,
  EditableTextCell,
  type EditableTableColumn,
} from "@/components/common/editable-table"
import { Badge, type BadgeVariant } from "@/components/ui/badge"
import type { BudgetLine } from "@/lib/dummy-data/types"
import { formatIDR } from "@/lib/format"
import { useCostCategories } from "@/lib/convex-data"
import { cn } from "cn"

type BudgetTableProps = {
  rows: BudgetLine[]
  onRowsChange?: (rows: BudgetLine[]) => void
  actualOf: (row: BudgetLine) => number
  deleteBlockedBy?: (row: BudgetLine) => string | undefined
  action?: ReactNode
}

function getStatus(
  actual: number,
  baseline: number,
  t: (key: string) => string
): {
  label: string
  variant: BadgeVariant
  icon: LucideIcon
} {
  if (actual === 0) {
    return { label: t("statusPlanned"), variant: "outline-slate", icon: Clock }
  }
  if (actual > baseline) {
    return {
      label: t("overBudget"),
      variant: "secondary-rose",
      icon: TriangleAlert,
    }
  }
  return {
    label: t("withinBudget"),
    variant: "secondary-emerald",
    icon: CheckCircle2,
  }
}

function budgetColumns(
  categoryOptions: { label: string; value: string }[],
  actualOf: (row: BudgetLine) => number,
  t: (key: string) => string
): EditableTableColumn<BudgetLine>[] {
  return [
    {
      id: "item",
      header: t("columns.item"),
      icon: Type,
      width: "w-48",
      cell: (row, update) => (
        <EditableTextCell
          value={row.description}
          onChange={(value) => update({ description: value })}
          placeholder={t("itemPlaceholder")}
        />
      ),
    },
    {
      id: "category",
      header: t("columns.category"),
      icon: Tag,
      width: "w-48",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.categoryId}
          onValueChange={(value) => update({ categoryId: value })}
          options={categoryOptions}
          placeholder={t("categoryPlaceholder")}
        />
      ),
    },
    {
      id: "status",
      header: t("columns.status"),
      icon: CircleDot,
      width: "w-32",
      cellClassName: "px-2 py-1",
      cell: (row) => {
        const status = getStatus(actualOf(row), row.baselineAmount, t)
        const StatusIcon = status.icon
        return (
          <Badge
            variant={status.variant}
            icon={<StatusIcon />}
            className="rounded-sm"
          >
            {status.label}
          </Badge>
        )
      },
    },
    {
      id: "baseline",
      header: t("columns.baseline"),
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
      id: "revised",
      header: t("columns.revised"),
      icon: Pencil,
      width: "w-36",
      align: "right",
      cell: (row, update) => (
        <EditableCurrencyCell
          value={row.revisedAmount}
          onChange={(value) => update({ revisedAmount: value })}
        />
      ),
    },
    {
      id: "actual",
      header: t("columns.actual"),
      icon: Receipt,
      width: "w-36",
      align: "right",
      cellClassName: "px-3 py-1 text-right text-sm tabular-nums",
      cell: (row) => formatIDR(actualOf(row)),
    },
    {
      id: "variance",
      header: t("columns.variance"),
      icon: TrendingUp,
      width: "w-36",
      align: "right",
      cellClassName: "px-3 py-1 text-right text-sm tabular-nums",
      cell: (row) => {
        const variance = actualOf(row) - row.baselineAmount
        return (
          <span
            className={cn(variance > 0 ? "text-red-600" : "text-emerald-600")}
          >
            {variance > 0 ? "+" : ""}
            {formatIDR(variance)}
          </span>
        )
      },
    },
  ]
}

export function EventBudgetTable({
  rows,
  onRowsChange,
  actualOf,
  deleteBlockedBy,
  action,
}: BudgetTableProps) {
  const costCategories = useCostCategories()
  const t = useTranslations("events.budget")
  const categoryOptions = costCategories.map((category) => ({
    label: category.name,
    value: category.id,
  }))

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={budgetColumns(categoryOptions, actualOf, (key) => t(key))}
      onRowsChange={onRowsChange}
      action={action}
      title={t("tableTitle")}
      minWidth="1110px"
      addLabel={t("addItem")}
      deleteLabel={(row) => row.description}
      deleteBlockedBy={deleteBlockedBy}
      createRow={() => ({
        id: `bl${Date.now()}`,
        categoryId: costCategories[0]?.id ?? "",
        description: "",
        baselineAmount: 0,
        revisedAmount: 0,
        actualAmount: 0,
      })}
    />
  )
}
