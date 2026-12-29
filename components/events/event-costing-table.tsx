"use client"

import * as React from "react"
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
import { useCollection } from "@/lib/store"

type CostingRow = BudgetLine & {
  status: "draft" | "pdp" | "hpp"
}

type CostingTableProps = {
  rows: BudgetLine[]
  recognized?: boolean
  onRowsChange?: (rows: BudgetLine[]) => void
}

const costingStatusOptions = [
  {
    label: "Draft",
    value: "draft",
    variant: "outline-slate" as const,
    icon: <FileText className="size-3" />,
  },
  {
    label: "PDP",
    value: "pdp",
    variant: "secondary-amber" as const,
    icon: <Clock className="size-3" />,
  },
  {
    label: "HPP",
    value: "hpp",
    variant: "secondary-emerald" as const,
    icon: <CheckCircle2 className="size-3" />,
  },
]

function costingColumns(
  categoryOptions: { label: string; value: string }[]
): EditableTableColumn<CostingRow>[] {
  return [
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
      id: "description",
      header: "Description",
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
      header: "Budget",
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
      id: "status",
      header: "Status",
      icon: CheckCircle2,
      width: "w-32",
      cell: (row, update) => (
        <EditableStatusCell
          value={row.status}
          onValueChange={(value) =>
            update({ status: value as CostingRow["status"] })
          }
          options={costingStatusOptions}
          placeholder="Select status"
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
  const costCategories = useCollection("costCategories")
  const categoryOptions = costCategories.map((category) => ({
    label: category.name,
    value: category.id,
  }))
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
      columns={costingColumns(categoryOptions)}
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
      title="Direct Cost Details"
      minWidth="1000px"
      addLabel="Add Item"
      deleteLabel={(row) => row.description || "direct cost"}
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
