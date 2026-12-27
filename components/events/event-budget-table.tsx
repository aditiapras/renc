"use client"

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
}

function getStatus(row: BudgetLine): {
  label: string
  variant: BadgeVariant
  icon: LucideIcon
} {
  if (row.actualAmount === 0) {
    return { label: "Planned", variant: "outline-slate", icon: Clock }
  }
  if (row.actualAmount > row.baselineAmount) {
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
  categoryOptions: { label: string; value: string }[]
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
        const status = getStatus(row)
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
      cell: (row, update) => (
        <EditableCurrencyCell
          value={row.actualAmount}
          onChange={(value) => update({ actualAmount: value })}
        />
      ),
    },
    {
      id: "variance",
      header: "Variance",
      icon: TrendingUp,
      width: "w-36",
      align: "right",
      cellClassName: "px-3 py-1 text-right text-sm tabular-nums",
      cell: (row) => {
        const variance = row.actualAmount - row.baselineAmount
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

export function EventBudgetTable({ rows, onRowsChange }: BudgetTableProps) {
  const costCategories = useCollection("costCategories")
  const categoryOptions = costCategories.map((category) => ({
    label: category.name,
    value: category.id,
  }))

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={budgetColumns(categoryOptions)}
      onRowsChange={onRowsChange}
      title="Budget by Category"
      minWidth="1110px"
      addLabel="Add Item"
      deleteLabel={(row) => row.description}
      createRow={() => ({
        id: `bl${Date.now()}`,
        categoryId: costCategories[0]?.id ?? "",
        description: "New budget item",
        baselineAmount: 0,
        revisedAmount: 0,
        actualAmount: 0,
      })}
    />
  )
}
