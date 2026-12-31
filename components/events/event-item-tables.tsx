"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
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
  unitOptions: Option[],
  t: (key: string) => string
): EditableTableColumn<EventConsumable>[] {
  return [
    {
      id: "date",
      header: t("date"),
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
      header: t("category"),
      icon: Tag,
      width: "w-36",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.category}
          onValueChange={(value) => update({ category: value })}
          options={categoryOptions}
          placeholder={t("categoryPlaceholder")}
        />
      ),
    },
    {
      id: "name",
      header: t("name"),
      icon: Type,
      width: "w-56",
      cell: (row, update) => (
        <EditableTextCell
          value={row.name}
          onChange={(value) => update({ name: value })}
          placeholder={t("namePlaceholder")}
        />
      ),
    },
    {
      id: "qty",
      header: t("qty"),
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
      header: t("unit"),
      icon: CircleDot,
      width: "w-28",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.unit}
          onValueChange={(value) => update({ unit: value })}
          options={unitOptions}
          placeholder={t("unitPlaceholder")}
        />
      ),
    },
    {
      id: "budgetLine",
      header: t("budgetLine"),
      icon: Receipt,
      width: "w-56",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.budgetLineId}
          onValueChange={(value) => update({ budgetLineId: value })}
          options={budgetOptions}
          placeholder={t("budgetLinePlaceholder")}
        />
      ),
    },
    {
      id: "amount",
      header: t("amount"),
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
  const t = useTranslations("events.items.consumable")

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
    if (!name) return t("errors.nameRequired")
    if (!row.category.trim()) return t("errors.categoryRequired")
    if (!row.budgetLineId) return t("errors.budgetLineRequired")
    if (row.amount <= 0) return t("errors.amountPositive")
    if (!row.date) return t("errors.dateRequired")
    const duplicate = allRows.some(
      (other) =>
        other.id !== row.id &&
        other.name.trim().toLowerCase() === name.toLowerCase() &&
        other.date === row.date &&
        Math.abs(other.amount - row.amount) < 0.005
    )
    if (duplicate) {
      return t("errors.duplicate", { name })
    }
    return undefined
  }

  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={consumableColumns(budgetOptions, categoryOptions, unitOptions, (key) => t(key))}
      onRowsChange={onRowsChange}
      validateRow={validateConsumable}
      commitWhen={(row) =>
        row.name.trim().length > 0 &&
        row.category.trim().length > 0 &&
        row.budgetLineId.length > 0 &&
        row.amount > 0
      }
      action={action}
      title={t("title")}
      minWidth="1100px"
      addLabel={t("add")}
      deleteLabel={(row) => row.name || t("newItemFallback")}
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
  const t = useTranslations("events.items.directCost")
  const budgetOptions: Option[] = budgetLines.map((line) => ({
    label: [costCategories.find((category) => category.id === line.categoryId)?.name, line.description]
      .filter(Boolean)
      .join(" — ") || line.id,
    value: line.id,
  }))
  const columns: EditableTableColumn<EventDirectCost>[] = [
    {
      id: "date",
      header: t("date"),
      icon: CalendarDays,
      width: "w-32",
      cell: (row, update) => (
        <EditableDateCell value={row.date} onChange={(value) => update({ date: value })} />
      ),
    },
    {
      id: "budgetLine",
      header: t("budgetLine"),
      icon: Receipt,
      width: "w-56",
      cell: (row, update) => (
        <EditableSelectCell
          value={row.budgetLineId}
          onValueChange={(value) => update({ budgetLineId: value })}
          options={budgetOptions}
          placeholder={t("budgetLinePlaceholder")}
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
          placeholder={t("descriptionPlaceholder")}
        />
      ),
    },
    {
      id: "amount",
      header: t("amount"),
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
    if (!row.description.trim()) return t("errors.descriptionRequired")
    if (row.amount <= 0) return t("errors.amountPositive")
    if (!row.budgetLineId) return t("errors.budgetLineRequired")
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
      title={t("title")}
      minWidth="860px"
      addLabel={t("add")}
      deleteLabel={(row) => row.description || t("newItemFallback")}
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
