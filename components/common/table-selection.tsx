"use client"

import * as React from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "cn"

type TableSelectionContextValue = {
  selected: Record<string, boolean>
  toggleRow: (key: string, checked: boolean) => void
  toggleAll: (keys: string[], checked: boolean) => void
}

const TableSelectionContext =
  React.createContext<TableSelectionContextValue | null>(null)

function useTableSelection() {
  const context = React.useContext(TableSelectionContext)
  if (!context) {
    throw new Error(
      "Table selection components must be used inside TableSelectionProvider"
    )
  }
  return context
}

export function TableSelectionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [selected, setSelected] = React.useState<Record<string, boolean>>({})

  const value = React.useMemo<TableSelectionContextValue>(
    () => ({
      selected,
      toggleRow: (key, checked) =>
        setSelected((prev) => {
          const next = { ...prev }
          if (checked) next[key] = true
          else delete next[key]
          return next
        }),
      toggleAll: (keys, checked) =>
        setSelected((prev) => {
          const next = { ...prev }
          keys.forEach((key) => {
            if (checked) next[key] = true
            else delete next[key]
          })
          return next
        }),
    }),
    [selected]
  )

  return (
    <TableSelectionContext.Provider value={value}>
      {children}
    </TableSelectionContext.Provider>
  )
}

export function TableSelectAllCheckbox({
  keys,
  className,
}: {
  keys: string[]
  className?: string
}) {
  const { selected, toggleAll } = useTableSelection()
  const allSelected = keys.length > 0 && keys.every((key) => selected[key])
  const someSelected = keys.some((key) => selected[key])

  return (
    <Checkbox
      aria-label="Select all rows"
      className={cn("cursor-pointer align-middle", className)}
      checked={allSelected}
      indeterminate={someSelected && !allSelected}
      onCheckedChange={(checked) => toggleAll(keys, Boolean(checked))}
    />
  )
}

export function TableRowCheckbox({
  rowKey,
  className,
}: {
  rowKey: string
  className?: string
}) {
  const { selected, toggleRow } = useTableSelection()

  return (
    <Checkbox
      aria-label="Select row"
      className={cn("cursor-pointer align-middle", className)}
      checked={Boolean(selected[rowKey])}
      onCheckedChange={(checked) => toggleRow(rowKey, Boolean(checked))}
    />
  )
}
