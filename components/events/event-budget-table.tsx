"use client"

import type { ReactNode } from "react"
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
import { useCollection } from "@/lib/store"
import { cn } from "cn"

type BudgetTableProps = {
  rows: BudgetLine[]
  onRowsChange?: (rows: BudgetLine[]) => void
  actualOf: (row: BudgetLine) => number
  deleteBlockedBy?: (row: BudgetLine) => string | undefined
  action?: ReactNode
}

function getStatus(actual: number, baseline: number): {
  label: string
  variant: BadgeVariant
  icon: LucideIcon
} {
  if (actual === 0) {
    return { label: "Planned", variant: "outline-slate", icon: Clock }
  }
  if (actual > baseline) {
    return {
      label: "Over budget",
      variant: "secondary-rose",
      icon: TriangleAlert,
    }
  }
  return {
    label: "Within budget",
    variant: "secondary-emerald",
    icon: CheckCircle2,
  }
}

function budgetColumns(
  categoryOptions: { label: string; value: string }[],
  actualOf: (row: BudgetLine) => number
): EditableTableColumn<BudgetLine>[] {
  return [
    {
      id: "item",
      header: "Item",
      icon: Type,
      width: "w-48",
      cell: (row, update) => (
        <EditableTextCell
          value={row.description}
          onChange={(value) => update({ description: value })}
          placeholder="Nama budget"
        />
      ),
    },
    {
      id: "category",
      header: "Category",
      icon: Tag,
      width: "w-48",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.categoryId}
          onValueChange={(value) => update({ categoryId: value })}
          options={categoryOptions}
          placeholder="Select category"
        />
      ),
    },
    {
      id: "status",
      header: "Status",
      icon: CircleDot,
      width: "w-32",
      cellClassName: "px-2 py-1",
      cell: (row) => {
        const status = getStatus(actualOf(row), row.baselineAmount)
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
      header: "Baseline",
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
      header: "Revised",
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
      header: "Actual",
      icon: Receipt,
      width: "w-36",
      align: "right",
      cellClassName: "px-3 py-1 text-right text-sm tabular-nums",
      cell: (row) => formatIDR(actualOf(row)),
    },
    {
      id: "variance",
      header: "Variance",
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
  const costCategories = useCollection("costCategories")
  const categoryOptions = costCategories.map((category) => ({
    label: category.name,
    value: category.id,
  }))

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={budgetColumns(categoryOptions, actualOf)}
      onRowsChange={onRowsChange}
      action={action}
      title="Budget by Category"
      minWidth="1110px"
      addLabel="Add Item"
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
