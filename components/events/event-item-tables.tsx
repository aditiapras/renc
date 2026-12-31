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
  EventDirectCost,
} from "@/lib/dummy-data/types"
import { todayLocal } from "@/lib/period"
import { useCostCategories, useItemCategories, useUnits } from "@/lib/convex-data"

type ConsumableTableProps = {
  rows: EventConsumable[]
  budgetLines: BudgetLine[]
  /** Tanggal default baris baru; pakai tanggal event, bukan hari ini. */
  defaultDate?: string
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
          placeholder="Nama barang"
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

export function EventConsumableTable({ rows, budgetLines, defaultDate, onRowsChange, action }: ConsumableTableProps) {
  const costCategories = useCostCategories()
  const itemCategories = useItemCategories()
  const units = useUnits()

  const budgetOptions: Option[] = budgetLines.map((line) => ({
    label: costCategories.find((category) => category.id === line.categoryId)?.name ?? line.description,
    value: line.id,
  }))
  const categoryOptions: Option[] = itemCategories.map((category) => ({ label: category.name, value: category.name }))
  const unitOptions: Option[] = units.map((unit) => ({ label: unit.name, value: unit.name }))

  // BETA-042: tabel inline adalah jalur yang dipakai pengguna; duplikat
  // (nama + tanggal + nominal sama) harus ditolak seperti ConsumableFormSheet.
  const validateConsumable = (row: EventConsumable, allRows: EventConsumable[]) => {
    const name = row.name.trim()
    if (!name) return "Nama barang wajib diisi."
    if (!row.category.trim()) return "Kategori consumable wajib dipilih."
    if (!row.budgetLineId) return "Pilih budget line untuk consumable ini."
    if (row.amount <= 0) return "Nominal consumable harus lebih dari 0."
    if (!row.date) return "Tanggal consumable wajib diisi."
    const duplicate = allRows.some(
      (other) =>
        other.id !== row.id &&
        other.name.trim().toLowerCase() === name.toLowerCase() &&
        other.date === row.date &&
        Math.abs(other.amount - row.amount) < 0.005
    )
    if (duplicate) {
      return `Consumable "${name}" dengan tanggal dan nominal yang sama sudah ada. Baris duplikat tidak disimpan.`
    }
    return undefined
  }

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={consumableColumns(budgetOptions, categoryOptions, unitOptions)}
      onRowsChange={onRowsChange}
      validateRow={validateConsumable}
      commitWhen={(row) =>
        row.name.trim().length > 0 &&
        row.category.trim().length > 0 &&
        row.budgetLineId.length > 0 &&
        row.amount > 0
      }
      action={action}
      title="Consumable Item"
      minWidth="1100px"
      addLabel="Add Consumable"
      deleteLabel={(row) => row.name || "barang baru"}
      createRow={() => ({
        id: `cons${Date.now()}`,
        date: defaultDate || todayLocal(),
        budgetLineId: budgetLines[0]?.id ?? "",
        category: "",
        name: "",
        qty: 0,
        unit: "",
        amount: 0,
      })}
    />
  )
}

type DirectCostTableProps = {
  rows: EventDirectCost[]
  budgetLines: BudgetLine[]
  /** Tanggal default baris baru; pakai tanggal event, bukan hari ini. */
  defaultDate?: string
  onRowsChange?: (rows: EventDirectCost[]) => void
  action?: ReactNode
}

export function EventDirectCostTable({ rows, budgetLines, defaultDate, onRowsChange, action }: DirectCostTableProps) {
  const costCategories = useCostCategories()
  const budgetOptions: Option[] = budgetLines.map((line) => ({
    label: [costCategories.find((category) => category.id === line.categoryId)?.name, line.description]
      .filter(Boolean)
      .join(" — ") || line.id,
    value: line.id,
  }))
  const columns: EditableTableColumn<EventDirectCost>[] = [
    {
      id: "date",
      header: "Date",
      icon: CalendarDays,
      width: "w-32",
      cell: (row, update) => (
        <EditableDateCell value={row.date} onChange={(value) => update({ date: value })} />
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
      id: "description",
      header: "Description",
      icon: Type,
      width: "w-56",
      cell: (row, update) => (
        <EditableTextCell
          value={row.description}
          onChange={(value) => update({ description: value })}
          placeholder="Deskripsi biaya"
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
        <EditableCurrencyCell value={row.amount} onChange={(value) => update({ amount: value })} />
      ),
    },
  ]

  // BETA-053: baris baru Direct Cost ditahan lokal sampai deskripsi dan nominal
  // valid (nominal > 0), supaya setiap ketikan tidak mengirim amount 0 ke server.
  const validateDirectCost = (row: EventDirectCost) => {
    if (!row.description.trim()) return "Deskripsi direct cost wajib diisi."
    if (row.amount <= 0) return "Nominal direct cost harus lebih dari 0."
    if (!row.budgetLineId) return "Pilih budget line untuk direct cost ini."
    return undefined
  }

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={columns}
      onRowsChange={onRowsChange}
      validateRow={validateDirectCost}
      commitWhen={(row) => row.description.trim().length > 0 && row.amount > 0}
      action={action}
      title="Direct Cost"
      minWidth="860px"
      addLabel="Add Direct Cost"
      deleteLabel={(row) => row.description || "biaya baru"}
      createRow={() => ({
        id: `dc${Date.now()}`,
        date: defaultDate || todayLocal(),
        budgetLineId: budgetLines[0]?.id ?? "",
        description: "",
        amount: 0,
      })}
    />
  )
}
