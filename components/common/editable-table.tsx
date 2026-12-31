"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { MoreHorizontal, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getStatusMeta } from "@/components/common/status-badge"
import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "cn"
import { formatDate } from "@/lib/format"

export type EditableTableOption = {
  label: string
  value: string
}

export type EditableTableColumn<T> = {
  id: string
  header: string
  icon?: React.ElementType
  width?: string
  align?: "left" | "right" | "center"
  cell: (row: T, update: (patch: Partial<T>) => void) => React.ReactNode
  headerClassName?: string
  cellClassName?: string
}

export type EditableTableProps<T> = {
  rows: T[]
  getRowId: (row: T) => string
  columns: EditableTableColumn<T>[]
  onRowsChange?: (rows: T[]) => void
  createRow?: () => T
  addLabel?: string
  deleteLabel?: (row: T) => string
  showDelete?: boolean
  deleteBlockedBy?: (row: T) => string | undefined
  minWidth?: string
  className?: string
  emptyMessage?: string
  title?: string
  action?: React.ReactNode
  /** Validasi sebelum perubahan disimpan. Kembalikan pesan error untuk menolak. */
  validateRow?: (row: T, allRows: T[]) => string | undefined
  /** Baris baru (pending) hanya disimpan ke parent setelah predikat ini true. */
  commitWhen?: (row: T) => boolean
}

const cellInputClass =
  "h-7 w-full border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"
const cellSelectTriggerClass =
  "h-7 w-full border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"

export function EditableTextCell({
  value,
  onChange,
  className,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  className?: string
  placeholder?: string
}) {
  // Commit-on-blur (parity EditableCurrencyCell): ketikan disimpan lokal dulu
  // supaya tidak ada mutasi server per karakter.
  const [draft, setDraft] = React.useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    if (draft !== value) onChange(draft)
    setDraft(null)
  }
  return (
    <Input
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault()
          event.currentTarget.blur()
        } else if (event.key === "Escape") {
          setDraft(null)
        }
      }}
      placeholder={placeholder}
      className={cn(cellInputClass, "truncate", className)}
    />
  )
}

export function EditableCurrencyCell({
  value,
  onChange,
  className,
}: {
  value: number
  onChange: (value: number) => void
  className?: string
}) {
  // BETA-029: input di-commit saat blur; tanda "-" ditolak dengan pesan,
  // bukan diam-diam dibalik menjadi positif.
  const [draft, setDraft] = React.useState<string | null>(null)
  const t = useTranslations("common.editable")
  return (
    <div className={cn("flex h-7 items-center px-2", className)}>
      <span className="mr-1 text-xs text-muted-foreground">Rp</span>
      <Input
        inputMode="numeric"
        value={draft ?? (value ? new Intl.NumberFormat("id-ID").format(value) : "")}
        placeholder="0"
        onFocus={() => setDraft(value ? String(value) : "")}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft === null) return
          const digits = draft.replace(/\D/g, "")
          if (draft.includes("-") && digits) {
            window.alert(t("negativeAmount"))
            setDraft(null)
            return
          }
          const next = digits ? Number(digits) : 0
          if (next !== value) onChange(next)
          setDraft(null)
        }}
        className="h-7 w-full border-0 bg-transparent px-0 text-right text-sm tabular-nums shadow-none focus-visible:ring-0"
      />
    </div>
  )
}

export function EditableNumberCell({
  value,
  onChange,
  className,
}: {
  value: number
  onChange: (value: number) => void
  className?: string
}) {
  // Commit-on-blur: digits dikumpulkan lokal, baru dikirim sebagai angka
  // saat blur/Enter agar tidak ada mutasi server per karakter.
  const [draft, setDraft] = React.useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const digits = draft.replace(/\D/g, "")
    const next = digits ? Number(digits) : 0
    if (next !== value) onChange(next)
    setDraft(null)
  }
  return (
    <Input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={draft ?? String(value)}
      onFocus={() => setDraft(String(value))}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault()
          event.currentTarget.blur()
        } else if (event.key === "Escape") {
          setDraft(null)
        }
      }}
      className={cn(
        cellInputClass,
        "text-right tabular-nums",
        className
      )}
    />
  )
}

export function EditableDateCell({
  value,
  onChange,
  className,
}: {
  value?: string
  onChange: (value: string) => void
  className?: string
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const t = useTranslations("common.editable")

  const openPicker = () => {
    const input = inputRef.current
    if (!input) return
    if (typeof input.showPicker === "function") {
      input.showPicker()
      return
    }
    input.click()
  }

  return (
    <div className={cn("relative h-7 w-full", className)}>
      <button
        type="button"
        onClick={openPicker}
        className={cn(
          cellInputClass,
          "cursor-pointer text-left",
          !value && "text-muted-foreground"
        )}
      >
        {value ? formatDate(value) : t("pickDate")}
      </button>
      <Input
        ref={inputRef}
        type="date"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="pointer-events-none absolute inset-0 size-full opacity-0"
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  )
}

export type EditableStatusOption = {
  label?: string
  value: string
  variant?: BadgeVariant
  icon?: React.ReactNode
}

export function EditableStatusCell({
  value,
  onValueChange,
  options,
  placeholder,
  className,
}: {
  value?: string
  onValueChange: (value: string) => void
  options: EditableStatusOption[]
  placeholder?: string
  className?: string
}) {
  const t = useTranslations("common.editable")
  const tStatus = useTranslations("common.status")
  const resolvedPlaceholder = placeholder ?? t("selectStatus")
  const statusLabel = (optionValue: string, fallback: string) => {
    const key = optionValue.trim().toLowerCase().replace(/\s+/g, "_")
    return tStatus.has(key) ? tStatus(key) : fallback
  }
  return (
    <Select
      value={value ?? ""}
      onValueChange={(next) => onValueChange(String(next ?? ""))}
    >
      <SelectTrigger
        className={cn(cellSelectTriggerClass, "min-w-0 truncate", className)}
      >
        <SelectValue className="min-w-0 truncate">
          {(selected) => {
            const option = options.find((item) => item.value === selected)
            if (!option) {
              return <span className="text-muted-foreground">{resolvedPlaceholder}</span>
            }
            const meta = getStatusMeta(option.value)
            const Icon = meta.icon
            return (
              <Badge
                variant={option.variant ?? meta.variant}
                icon={option.icon ?? <Icon />}
                className="rounded-sm"
              >
                {option.label ?? statusLabel(option.value, meta.label)}
              </Badge>
            )
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="p-1 w-fit">
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="text-muted-foreground data-[selected]:text-foreground data-[highlighted]:text-foreground"
          >
            {option.label ?? statusLabel(option.value, getStatusMeta(option.value).label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function EditableSelectCell({
  value,
  onValueChange,
  options,
  placeholder,
  className,
}: {
  value: string
  onValueChange: (value: string) => void
  options: EditableTableOption[]
  placeholder?: string
  className?: string
}) {
  const t = useTranslations("common.editable")
  const resolvedPlaceholder = placeholder ?? t("select")
  return (
    <Select value={value} onValueChange={(next) => onValueChange(String(next ?? ""))}>
      <SelectTrigger
        className={cn(cellSelectTriggerClass, "min-w-0 truncate", className)}
      >
        <SelectValue className="min-w-0 truncate">
          {(selected) => (
            <span className="truncate">
              {options.find((option) => option.value === selected)?.label ??
                resolvedPlaceholder}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="p-1 w-fit">
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="text-muted-foreground data-[selected]:text-foreground data-[highlighted]:text-foreground"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function EditableTable<T>({
  rows,
  getRowId,
  columns,
  onRowsChange,
  createRow,
  addLabel,
  deleteLabel,
  showDelete = true,
  deleteBlockedBy,
  minWidth = "960px",
  className,
  emptyMessage,
  title,
  action,
  validateRow,
  commitWhen,
}: EditableTableProps<T>) {
  const t = useTranslations("common.editable")
  const resolvedAddLabel = addLabel ?? t("addItem")
  const resolvedEmptyMessage = emptyMessage ?? t("noItems")
  const [items, setItems] = React.useState<T[]>(() => rows)
  // Baris baru belum disimpan sampai ada perubahan pertama, agar nilai
  // default/placeholder tidak langsung tersimpan permanen.
  const [pendingIds, setPendingIds] = React.useState<Set<string>>(() => new Set())
  const [validationError, setValidationError] = React.useState<string | null>(null)

  // Bandingkan isi baris (bukan referensi array) agar parent yang membuat
  // array baru tiap render (mis. turunan prepareDb / storage event tab lain)
  // tidak memicu reset loop. Sinkronisasi dari prop TIDAK pernah memanggil
  // onRowsChange, sehingga dua tab tidak saling menulis balik.
  const rowsKey = React.useMemo(() => JSON.stringify(rows), [rows])
  const lastKeyRef = React.useRef(rowsKey)
  React.useEffect(() => {
    if (lastKeyRef.current === rowsKey) return
    lastKeyRef.current = rowsKey
    // BETA-053: baris pending (belum lolos commitWhen) tetap dipertahankan
    // saat parent mengirim ulang baris yang sudah tersimpan.
    setItems((prev) => {
      if (JSON.stringify(prev) === rowsKey) return prev
      const pendingRows = prev.filter((row) => pendingIds.has(getRowId(row)))
      return pendingRows.length ? [...rows, ...pendingRows] : rows
    })
    setPendingIds((prev) => {
      if (prev.size === 0) return prev
      const kept = new Set(
        [...prev].filter((id) =>
          rows.every((row) => getRowId(row) !== id)
        )
      )
      return kept.size === prev.size ? prev : kept
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsKey, rows])

  const commit = (next: T[]) => {
    // BETA-053: baris baru yang masih pending (belum lolos commitWhen) tidak
    // boleh ikut terkirim ke parent/server saat baris lain disimpan.
    const persisted = next.filter((row) => !pendingIds.has(getRowId(row)))
    const nextKey = JSON.stringify(persisted)
    setItems(next)
    // Jangan tulis balik bila isi sama persis dengan prop (tidak ada perubahan nyata).
    if (nextKey === rowsKey) return
    onRowsChange?.(persisted)
  }

  const updateRow = (id: string, patch: Partial<T>) => {
    const next = items.map((row) =>
      getRowId(row) === id ? { ...row, ...patch } : row
    )
    const updated = next.find((row) => getRowId(row) === id)
    const wasPending = pendingIds.has(id)
    const readyToCommit = !wasPending || !commitWhen || (updated ? commitWhen(updated) : false)
    if (updated && readyToCommit && validateRow) {
      const error = validateRow(updated, next)
      if (error) {
        // Tolak perubahan: tampilkan peringatan, baris tidak disimpan.
        setValidationError(error)
        // Baris baru tetap lokal (belum tersimpan ke parent) agar pengguna
        // bisa memperbaiki isian atau menghapusnya; baris lama tidak diubah.
        if (wasPending) setItems(next)
        return
      }
    }
    if (readyToCommit) setValidationError(null)
    // Baris baru tetap pending sampai lengkap (commitWhen) agar tidak ada
    // tagihan/jurnal dari baris placeholder yang belum berisi data nyata.
    if (wasPending && !readyToCommit) {
      setItems(next)
      return
    }
    if (wasPending) {
      const remaining = new Set(pendingIds)
      remaining.delete(id)
      setPendingIds(remaining)
      // Pending lain (kalau ada) tetap ditahan; hanya baris ini yang dikirim.
      const persisted = next.filter(
        (row) => !remaining.has(getRowId(row))
      )
      const nextKey = JSON.stringify(persisted)
      setItems(next)
      if (nextKey === rowsKey) return
      onRowsChange?.(persisted)
      return
    }
    commit(next)
  }

  const deleteRow = (id: string) => {
    const row = items.find((item) => getRowId(item) === id)
    if (row && deleteBlockedBy?.(row)) return
    setValidationError(null)
    if (pendingIds.has(id)) {
      setItems(items.filter((item) => getRowId(item) !== id))
      const remaining = new Set(pendingIds)
      remaining.delete(id)
      setPendingIds(remaining)
      return
    }
    commit(items.filter((item) => getRowId(item) !== id))
  }

  const addRow = () => {
    if (!createRow) return
    const row = createRow()
    const id = getRowId(row)
    setItems([...items, row])
    setPendingIds(new Set(pendingIds).add(id))
  }

  return (
    <div className={cn("overflow-hidden border-b", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 py-2">
          {title ? (
            <p className="text-base font-medium tracking-tight">{title}</p>
          ) : (
            <span />
          )}
          {action}
        </div>
      )}
      {validationError && (
        <div
          role="alert"
          className="mb-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {validationError}
        </div>
      )}
      <div className="overflow-x-auto border-t">
        <Table
          className="table-fixed border-separate border-spacing-0"
          style={{ minWidth }}
        >
          <TableHeader>
            <TableRow className="bg-muted/70">
              {columns.map((column) => {
                const Icon = column.icon
                const align = column.align ?? "left"
                return (
                  <TableHead
                    key={column.id}
                    className={cn(
                      "h-8 border-b border-r px-3 text-sm font-medium text-muted-foreground last:border-r-0",
                      column.width,
                      align === "right" && "text-right",
                      align === "center" && "text-center",
                      column.headerClassName
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex items-center gap-2",
                        align === "right" && "justify-end",
                        align === "center" && "justify-center"
                      )}
                    >
                      {Icon && <Icon className="size-3.5" />}
                      {column.header}
                    </span>
                  </TableHead>
                )
              })}
              {showDelete && (
                <TableHead className="h-8 w-10 border-b px-2 text-center">
                  <MoreHorizontal className="mx-auto size-4 text-muted-foreground" />
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length + (showDelete ? 1 : 0)}
                  className="h-12 px-3 text-center text-sm text-muted-foreground border-b"
                >
                  {resolvedEmptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              items.map((row) => {
                const rowId = getRowId(row)
                const update = (patch: Partial<T>) => updateRow(rowId, patch)
                const blocked = deleteBlockedBy?.(row)
                return (
                  <TableRow key={rowId} className="hover:bg-transparent">
                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(
                          "relative border-b border-r p-0 last:border-r-0 hover:bg-muted/50 focus-within:z-10 focus-within:after:pointer-events-none focus-within:after:absolute focus-within:after:inset-0 focus-within:after:border focus-within:after:border-emerald-500 focus-within:after:content-['']",
                          column.cellClassName
                        )}
                      >
                        {column.cell(row, update)}
                      </TableCell>
                    ))}
                    {showDelete && (
                      <TableCell className="border-b p-0 text-center">
                        <Tooltip>
                          <TooltipTrigger render={<span className="inline-flex" />}>
                            <ConfirmDeleteDialog
                              disabled={!!blocked}
                              title={t("deleteRowTitle", {
                                name: deleteLabel ? deleteLabel(row) : t("deleteRowFallback"),
                              })}
                              description={t("deleteRowDescription")}
                              onConfirm={() => deleteRow(rowId)}
                              trigger={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={t("deleteRowTitle", {
                                    name: deleteLabel ? deleteLabel(row) : t("deleteRowFallback"),
                                  })}
                                  disabled={!!blocked}
                                  className="size-7 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 />
                                </Button>
                              }
                            />
                          </TooltipTrigger>
                          {blocked && <TooltipContent>{blocked}</TooltipContent>}
                        </Tooltip>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      {createRow && (
        <Button
          type="button"
          variant="ghost"
          onClick={addRow}
          className="w-full justify-start rounded-none px-3 text-muted-foreground hover:bg-muted/30 hover:text-foreground"
        >
          <Plus />
          {resolvedAddLabel}
        </Button>
      )}
    </div>
  )
}
