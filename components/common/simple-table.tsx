import * as React from "react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  TableRowCheckbox,
  TableSelectAllCheckbox,
  TableSelectionProvider,
} from "@/components/common/table-selection"

export type SimpleTableColumn<T> = {
  key: string
  header: React.ReactNode
  cell: (row: T, index: number) => React.ReactNode
  className?: string
  headerClassName?: string
}

export type SimpleTableProps<T> = {
  columns: SimpleTableColumn<T>[]
  rows: T[]
  getRowKey?: (row: T, index: number) => React.Key
  emptyMessage?: string
  className?: string
  enableRowSelection?: boolean
}

export function SimpleTable<T>({
  columns,
  rows,
  getRowKey,
  emptyMessage,
  className,
  enableRowSelection = true,
}: SimpleTableProps<T>) {
  const t = useTranslations("common.simpleTable")
  const resolvedEmptyMessage = emptyMessage ?? t("empty")
  const rowKeys = rows.map((row, index) =>
    getRowKey ? String(getRowKey(row, index)) : String(index)
  )

  return (
    <TableSelectionProvider>
      <div className={cn("rounded-lg border", className)}>
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="bg-muted hover:bg-muted">
              {enableRowSelection && (
                <TableHead className="w-10 border-b border-border px-3">
                  <TableSelectAllCheckbox keys={rowKeys} />
                </TableHead>
              )}
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={cn(
                    "whitespace-nowrap border-b border-border px-3 text-muted-foreground",
                    column.className?.includes("text-right") && "text-right",
                    column.headerClassName
                  )}
                >
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="[&>tr:last-child>td]:border-b-0">
            {rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length + (enableRowSelection ? 1 : 0)}
                  className="px-3 py-8 text-center text-muted-foreground"
                >
                  {resolvedEmptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, index) => {
                const key = rowKeys[index]
                return (
                  <TableRow key={key}>
                    {enableRowSelection && (
                      <TableCell className="w-10 border-b border-border px-3">
                        <TableRowCheckbox rowKey={key} />
                      </TableCell>
                    )}
                    {columns.map((column) => (
                      <TableCell
                        key={column.key}
                        className={cn(
                          "whitespace-nowrap border-b border-border px-3",
                          column.className
                        )}
                      >
                        {column.cell(row, index)}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </TableSelectionProvider>
  )
}
