"use client"

import type { ReactNode } from "react"
import {
  CalendarDays,
  CircleDot,
  Hash,
  Receipt,
  Tag,
  Type,
  Wallet,
} from "lucide-react"

import {
  EditableCurrencyCell,
  EditableDateCell,
  EditableNumberCell,
  EditableSelectCell,
  EditableTable,
  EditableTextCell,
  type EditableTableColumn,
} from "@/components/common/editable-table"
import type {
  BudgetLine,
  EventConsumable,
} from "@/lib/dummy-data/types"
import { useCollection } from "@/lib/store"

type ConsumableTableProps = {
  rows: EventConsumable[]
  budgetLines: BudgetLine[]
  onRowsChange?: (rows: EventConsumable[]) => void
  action?: ReactNode
}

type Option = { label: string; value: string }

function consumableColumns(
  budgetOptions: Option[],
  categoryOptions: Option[],
  unitOptions: Option[]
): EditableTableColumn<EventConsumable>[] {
  return [
    {
      id: "date",
      header: "Date",
      icon: CalendarDays,
      width: "w-32",
      cell: (row, update) => (
        <EditableDateCell
          value={row.date}
          onChange={(value) => update({ date: value })}
        />
      ),
    },
    {
      id: "category",
      header: "Kategori",
      icon: Tag,
      width: "w-36",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.category}
          onValueChange={(value) => update({ category: value })}
          options={categoryOptions}
          placeholder="Pilih kategori"
        />
      ),
    },
    {
      id: "name",
      header: "Nama Barang",
      icon: Type,
      width: "w-56",
      cell: (row, update) => (
        <EditableTextCell
          value={row.name}
          onChange={(value) => update({ name: value })}
        />
      ),
    },
    {
      id: "qty",
      header: "Qty",
      icon: Hash,
      width: "w-24",
      align: "right",
      cell: (row, update) => (
        <EditableNumberCell
          value={row.qty}
          onChange={(value) => update({ qty: value })}
        />
      ),
    },
    {
      id: "unit",
      header: "Satuan",
      icon: CircleDot,
      width: "w-28",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.unit}
          onValueChange={(value) => update({ unit: value })}
          options={unitOptions}
          placeholder="Pilih satuan"
        />
      ),
    },
    {
      id: "budgetLine",
      header: "Budget Line",
      icon: Receipt,
      width: "w-56",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.budgetLineId}
          onValueChange={(value) => update({ budgetLineId: value })}
          options={budgetOptions}
          placeholder="Pilih budget line"
        />
      ),
    },
    {
      id: "amount",
      header: "Nominal",
      icon: Wallet,
      width: "w-36",
      align: "right",
      cell: (row, update) => (
        <EditableCurrencyCell
          value={row.amount}
          onChange={(value) => update({ amount: value })}
        />
      ),
    },
  ]
}

export function EventConsumableTable({ rows, budgetLines, onRowsChange, action }: ConsumableTableProps) {
  const costCategories = useCollection("costCategories")
  const itemCategories = useCollection("itemCategories")
  const units = useCollection("units")

  const budgetOptions: Option[] = budgetLines.map((line) => ({
    label: costCategories.find((category) => category.id === line.categoryId)?.name ?? line.description,
    value: line.id,
  }))
  const categoryOptions: Option[] = itemCategories.map((category) => ({ label: category.name, value: category.name }))
  const unitOptions: Option[] = units.map((unit) => ({ label: unit.name, value: unit.name }))

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={consumableColumns(budgetOptions, categoryOptions, unitOptions)}
      onRowsChange={onRowsChange}
      action={action}
      title="Consumable Item"
      minWidth="1100px"
      addLabel="Add Consumable"
      deleteLabel={(row) => row.name}
      createRow={() => ({
        id: `cons${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        budgetLineId: budgetLines[0]?.id ?? "",
        category: "",
        name: "Barang baru",
        qty: 0,
        unit: "",
        amount: 0,
      })}
    />
  )
}
