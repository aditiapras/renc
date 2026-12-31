"use client"

import * as React from "react"
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table"
import { useTranslations } from "next-intl"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import {
  parseAsInteger,
  parseAsString,
  useQueryStates,
} from "nuqs"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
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
import { ChevronDown, ChevronsUpDown, ChevronUp } from "@keyline-icons/react"

export type DataTableColumnMeta = {
  cellClassName?: string
  headerClassName?: string
}

export type DataTableFilterOption = {
  label: string
  value: string
}

export type DataTableFilter = {
  columnId: string
  label?: string
  options?: DataTableFilterOption[]
  placeholder?: string
}

const ALL_FILTER_VALUE = "__all__"
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]
const EMPTY_FILTERS: DataTableFilter[] = []

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSelectionFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
    equalsString: filterFn_equalsString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
    datetime: sortFn_datetime,
  },
  columnMeta: {} as DataTableColumnMeta,
})

export type DataTableFeatures = typeof features

export type DataTableClassNames = {
  root?: string
  toolbar?: string
  filters?: string
  filterSelect?: string
  selectionActions?: string
  searchWrapper?: string
  searchIcon?: string
  searchInput?: string
  tableWrapper?: string
  table?: string
  header?: string
  headerRow?: string
  headerCell?: string
  headerContent?: string
  sortButton?: string
  body?: string
  row?: string
  cell?: string
  checkbox?: string
  empty?: string
  pagination?: string
  paginationInfo?: string
  paginationControls?: string
  paginationButton?: string
  pageSize?: string
  pageSizeSelect?: string
}

export type DataTableProps<TData extends RowData> = {
  data: TData[]
  columns: Array<ColumnDef<DataTableFeatures, TData, unknown>>
  getRowId?: (originalRow: TData, index: number) => string
  className?: string
  classNames?: DataTableClassNames
  emptyMessage?: React.ReactNode
  /** Aktifkan sorting (klik header untuk cycle asc -> desc -> default). Default true. */
  enableSorting?: boolean
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  /** Checkbox selection di kolom paling kiri. Default false. */
  enableRowSelection?: boolean
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  /** Input search global di atas tabel. Default false. */
  enableGlobalSearch?: boolean
  globalFilter?: string
  onGlobalFilterChange?: OnChangeFn<string>
  searchPlaceholder?: string
  /** Aktifkan dropdown filter di sebelah search global. Default false. */
  enableFilter?: boolean
  /**
   * Daftar filter per kolom. `options` boleh dikosongkan untuk mengambil nilai
   * unik of data secara otomatis.
   */
  filters?: DataTableFilter[]
  /** Tampilkan action bar saat ada baris terpilih (butuh enableRowSelection). Default false. */
  enableSelectionActions?: boolean
  /**
   * Tombol aksi untuk baris terpilih. Bisa ReactNode biasa atau fungsi yang
   * menerima baris terpilih (`TData[]`) agar tombol bisa memproses datanya.
   */
  selectionActions?:
  | React.ReactNode
  | ((selectedRows: TData[]) => React.ReactNode)
  /** Aktifkan pagination. Default false. */
  enablePagination?: boolean
  /** Jumlah baris per halaman awal (default). */
  pageSize?: number
  /** Pilihan jumlah baris per halaman pada dropdown. Default [10, 20, 50, 100]. */
  pageSizeOptions?: number[]
  pagination?: PaginationState
  onPaginationChange?: OnChangeFn<PaginationState>
  /** Prefix key untuk state URL (search, filter, pagination) via nuqs. */
  queryKey?: string
}

function resolveUpdater<T>(updater: T | ((old: T) => T), old: T): T {
  return typeof updater === "function"
    ? (updater as (old: T) => T)(old)
    : updater
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  getRowId,
  className,
  classNames,
  emptyMessage,
  enableSorting = true,
  sorting: sortingProp,
  onSortingChange: onSortingChangeProp,
  enableRowSelection = true,
  rowSelection: rowSelectionProp,
  onRowSelectionChange: onRowSelectionChangeProp,
  enableGlobalSearch = false,
  globalFilter: globalFilterProp,
  onGlobalFilterChange: onGlobalFilterChangeProp,
  searchPlaceholder,
  enableFilter = false,
  filters = EMPTY_FILTERS,
  enableSelectionActions = false,
  selectionActions,
  enablePagination = false,
  pageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  pagination: paginationProp,
  onPaginationChange: onPaginationChangeProp,
  queryKey = "table",
}: DataTableProps<TData>) {
  const t = useTranslations("common.table")
  const resolvedEmptyMessage = emptyMessage ?? t("empty")
  const resolvedSearchPlaceholder = searchPlaceholder ?? t("searchPlaceholder")
  const [internalSorting, setInternalSorting] = React.useState<SortingState>([])
  const [internalRowSelection, setInternalRowSelection] =
    React.useState<RowSelectionState>({})
  const qKey = `${queryKey}_q`
  const pageKey = `${queryKey}_page`
  const sizeKey = `${queryKey}_size`
  const filterKeys = React.useMemo(
    () =>
      Object.fromEntries(
        filters.map((filter) => [
          filter.columnId,
          `${queryKey}_f_${filter.columnId}`,
        ])
      ) as Record<string, string>,
    [queryKey, filters]
  )

  const parsers = React.useMemo(() => {
    const map: Record<
      string,
      | ReturnType<typeof parseAsString.withDefault>
      | ReturnType<typeof parseAsInteger.withDefault>
    > = {
      [qKey]: parseAsString.withDefault(""),
      [pageKey]: parseAsInteger.withDefault(1),
      [sizeKey]: parseAsInteger.withDefault(pageSize),
    }
    for (const filter of filters) {
      map[filterKeys[filter.columnId]] = parseAsString.withDefault("")
    }
    return map
  }, [qKey, pageKey, sizeKey, pageSize, filters, filterKeys])

  const [urlState, setUrlState] = useQueryStates(parsers, {
    history: "replace",
    clearOnDefault: true,
  })

  const urlGlobalFilter = String(urlState[qKey] ?? "")
  const urlPage = Math.max(1, Number(urlState[pageKey] ?? 1))
  const urlPageSize = Math.max(1, Number(urlState[sizeKey] ?? pageSize))

  const sorting = sortingProp ?? internalSorting
  const rowSelection = rowSelectionProp ?? internalRowSelection
  const globalFilter = globalFilterProp ?? urlGlobalFilter
  const pagination: PaginationState =
    paginationProp ?? { pageIndex: urlPage - 1, pageSize: urlPageSize }
  const columnFilters: ColumnFiltersState = React.useMemo(
    () =>
      filters
        .map((filter) => ({
          id: filter.columnId,
          value: String(urlState[filterKeys[filter.columnId]] ?? ""),
        }))
        .filter((filter) => filter.value !== ""),
    [filters, filterKeys, urlState]
  )
  const effectivePagination = enablePagination
    ? pagination
    : { pageIndex: 0, pageSize: Math.max(data.length, 1) }

  const handleSortingChange: OnChangeFn<SortingState> = React.useCallback(
    (updater) => {
      if (onSortingChangeProp) {
        onSortingChangeProp(updater)
      } else {
        setInternalSorting((old) => resolveUpdater(updater, old))
      }
    },
    [onSortingChangeProp]
  )

  const handleRowSelectionChange: OnChangeFn<RowSelectionState> =
    React.useCallback(
      (updater) => {
        if (onRowSelectionChangeProp) {
          onRowSelectionChangeProp(updater)
        } else {
          setInternalRowSelection((old) => resolveUpdater(updater, old))
        }
      },
      [onRowSelectionChangeProp]
    )

  const handleGlobalFilterChange: OnChangeFn<string> = React.useCallback(
    (updater) => {
      if (onGlobalFilterChangeProp) {
        onGlobalFilterChangeProp(updater)
        return
      }
      const next = resolveUpdater(updater, globalFilter)
      void setUrlState({ [qKey]: next, [pageKey]: 1 } as never)
    },
    [onGlobalFilterChangeProp, globalFilter, setUrlState, qKey, pageKey]
  )

  const handleColumnFiltersChange: OnChangeFn<ColumnFiltersState> =
    React.useCallback(
      (updater) => {
        const next = resolveUpdater(updater, columnFilters)
        const patch: Record<string, string | number> = { [pageKey]: 1 }
        for (const filter of filters) {
          const value = next.find((item) => item.id === filter.columnId)?.value
          patch[filterKeys[filter.columnId]] =
            value === undefined || value === null ? "" : String(value)
        }
        void setUrlState(patch as never)
      },
      [columnFilters, filters, filterKeys, setUrlState, pageKey]
    )

  const handlePaginationChange: OnChangeFn<PaginationState> = React.useCallback(
    (updater) => {
      if (onPaginationChangeProp) {
        onPaginationChangeProp(updater)
        return
      }
      const next = resolveUpdater(updater, pagination)
      void setUrlState({
        [pageKey]: next.pageIndex + 1,
        [sizeKey]: next.pageSize,
      } as never)
    },
    [onPaginationChangeProp, pagination, setUrlState, pageKey, sizeKey]
  )

  const selectionColumn = React.useMemo<
    ColumnDef<DataTableFeatures, TData, unknown>
  >(
    () => ({
      id: "__select__",
      enableSorting: false,
      enableGlobalFilter: false,
      header: ({ table }) => (
        <Checkbox
          aria-label={t("selectAllRows")}
          className={cn("cursor-pointer align-middle", classNames?.checkbox)}
          checked={table.getIsAllRowsSelected()}
          indeterminate={
            !table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()
          }
          onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={t("selectRow")}
          className={cn("cursor-pointer align-middle", classNames?.checkbox)}
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        />
      ),
    }),
    [classNames?.checkbox, t]
  )

  const filterColumnIds = React.useMemo(
    () => new Set(enableFilter ? filters.map((filter) => filter.columnId) : []),
    [enableFilter, filters]
  )

  const allColumns = React.useMemo(() => {
    const mappedColumns =
      filterColumnIds.size > 0
        ? columns.map((column) => {
          const columnDef = column as {
            id?: string
            accessorKey?: string | number | symbol
          }
          const columnId =
            columnDef.id ??
            (columnDef.accessorKey != null
              ? String(columnDef.accessorKey)
              : undefined)
          if (!columnId || !filterColumnIds.has(columnId)) return column
          return {
            ...column,
            filterFn: "equalsString",
          } as ColumnDef<DataTableFeatures, TData, unknown>
        })
        : columns
    return enableRowSelection
      ? [selectionColumn, ...mappedColumns]
      : mappedColumns
  }, [enableRowSelection, selectionColumn, columns, filterColumnIds])

  const table = useTable({
    features,
    columns: allColumns,
    data,
    getRowId,
    state: {
      sorting,
      rowSelection,
      globalFilter,
      columnFilters,
      pagination: effectivePagination,
    },
    onSortingChange: handleSortingChange,
    onRowSelectionChange: handleRowSelectionChange,
    onGlobalFilterChange: handleGlobalFilterChange,
    onColumnFiltersChange: handleColumnFiltersChange,
    onPaginationChange: handlePaginationChange,
    enableSorting,
    sortDescFirst: false,
    enableRowSelection,
    enableColumnFilters: enableFilter,
    enableGlobalFilter: enableGlobalSearch,
    globalFilterFn: "includesString",
    autoResetPageIndex: false,
  })

  const rows = table.getRowModel().rows
  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original)
  const showSelectionActions =
    enableSelectionActions &&
    enableRowSelection &&
    selectedRows.length > 0
  const activeFilters = enableFilter ? filters : []
  const showToolbar =
    enableGlobalSearch || activeFilters.length > 0 || showSelectionActions

  const getFilterOptions = (
    filter: DataTableFilter
  ): DataTableFilterOption[] => {
    if (filter.options) return filter.options
    const column = table.getColumn(filter.columnId)
    const values = new Set<string>()
    data.forEach((row, index) => {
      const value = column?.accessorFn
        ? column.accessorFn(row, index)
        : (row as Record<string, unknown>)[filter.columnId]
      if (value !== null && value !== undefined && value !== "") {
        values.add(String(value))
      }
    })
    return Array.from(values)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ label: value, value }))
  }
  const pageCount = table.getPageCount()
  const rowCount = table.getRowCount()
  const pageIndex = table.state.pagination.pageIndex
  const firstRow = rowCount === 0 ? 0 : pageIndex * pagination.pageSize + 1
  const lastRow = Math.min((pageIndex + 1) * pagination.pageSize, rowCount)
  const resolvedPageSizeOptions = Array.from(
    new Set([...pageSizeOptions, pagination.pageSize])
  ).sort((a, b) => a - b)

  return (
    <div className={cn("w-full", className, classNames?.root)}>
      {showToolbar && (
        <div
          className={cn(
            "mb-3 flex flex-wrap items-center justify-between gap-3",
            classNames?.toolbar
          )}
        >
          <div className="flex flex-1 flex-wrap items-center gap-2">
            {enableGlobalSearch && (
              <InputGroup
                className={cn("max-w-xs", classNames?.searchWrapper)}
              >
                <InputGroupAddon>
                  <Search className={cn(classNames?.searchIcon)} />
                </InputGroupAddon>
                <InputGroupInput
                  value={String(table.state.globalFilter ?? "")}
                  onChange={(event) =>
                    table.setGlobalFilter(event.target.value)
                  }
                  placeholder={resolvedSearchPlaceholder}
                  aria-label={resolvedSearchPlaceholder}
                  className={cn(classNames?.searchInput)}
                />
              </InputGroup>
            )}
            {activeFilters.length > 0 && (
              <div
                className={cn(
                  "flex flex-wrap items-center gap-2",
                  classNames?.filters
                )}
              >
                {activeFilters.map((filter) => {
                  const column = table.getColumn(filter.columnId)
                  if (!column) return null
                  const options = getFilterOptions(filter)
                  const currentValue =
                    (column.getFilterValue() as string | undefined) ??
                    ALL_FILTER_VALUE
                  const label =
                    filter.label ??
                    (typeof column.columnDef.header === "string"
                      ? column.columnDef.header
                      : filter.columnId)
                  const placeholder = filter.placeholder ?? t("filterLabel", { label })

                  return (
                    <Select
                      key={filter.columnId}
                      value={currentValue}
                      onValueChange={(value) =>
                        column.setFilterValue(
                          !value || value === ALL_FILTER_VALUE
                            ? undefined
                            : value
                        )
                      }
                    >
                      <SelectTrigger
                        aria-label={placeholder}
                        className={cn(
                          "min-w-32 bg-background",
                          currentValue === ALL_FILTER_VALUE &&
                          "text-muted-foreground",
                          classNames?.filterSelect
                        )}
                      >
                        <SelectValue placeholder={placeholder}>
                          {(value) =>
                            !value || value === ALL_FILTER_VALUE ? (
                              <span className="text-muted-foreground">
                                {placeholder}
                              </span>
                            ) : (
                              (options.find(
                                (option) => option.value === value
                              )?.label ?? String(value))
                            )
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="p-1 w-full">
                        <SelectItem
                          value={ALL_FILTER_VALUE}
                          className="text-muted-foreground data-[selected]:text-foreground data-[highlighted]:text-foreground"
                        >
                          {t("allOption", { label })}
                        </SelectItem>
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
                })}
              </div>
            )}
          </div>
          {showSelectionActions && (
            <div
              className={cn(
                "ml-auto flex items-center gap-2",
                classNames?.selectionActions
              )}
            >
              {typeof selectionActions === "function"
                ? selectionActions(selectedRows)
                : selectionActions}
            </div>
          )}
        </div>
      )}

      <div className={cn("w-full", classNames?.tableWrapper)}>
        <Table
          className={cn(
            "border-separate border-spacing-0",
            classNames?.table
          )}
        >
          <TableHeader className={cn(classNames?.header)}>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className={cn(classNames?.headerRow)}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sortDirection = header.column.getIsSorted()
                  const meta = header.column.columnDef.meta
                  const alignRight =
                    meta?.cellClassName?.includes("text-right") ||
                    meta?.headerClassName?.includes("text-right")

                  return (
                    <TableHead
                      key={header.id}
                      aria-sort={
                        sortDirection === "asc"
                          ? "ascending"
                          : sortDirection === "desc"
                            ? "descending"
                            : undefined
                      }
                      className={cn(
                        "whitespace-nowrap border-b border-border px-3 text-muted-foreground",
                        alignRight && "text-right",
                        classNames?.headerCell,
                        meta?.headerClassName
                      )}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={cn(
                            "flex flex-col gap-1.5",
                            alignRight && "items-end text-right",
                            classNames?.headerContent
                          )}
                        >
                          {canSort ? (
                            <button
                              type="button"
                              onClick={() => header.column.toggleSorting()}
                              className={cn(
                                "inline-flex cursor-pointer items-center gap-1 text-left font-medium select-none hover:text-foreground",
                                alignRight && "justify-end text-right",
                                classNames?.sortButton
                              )}
                            >
                              <table.FlexRender header={header} />
                              {sortDirection === "asc" ? (
                                <ChevronUp className="size-3.5" />
                              ) : sortDirection === "desc" ? (
                                <ChevronDown className="size-3.5" />
                              ) : (
                                <ChevronsUpDown className="size-3.5 opacity-50" />
                              )}
                            </button>
                          ) : (
                            <table.FlexRender header={header} />
                          )}
                        </div>
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody
            className={cn("[&>tr:last-child>td]:border-b-0", classNames?.body)}
          >
            {rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={allColumns.length}
                  className={cn(
                    "border-b-0 px-3 py-8 text-center text-muted-foreground",
                    classNames?.empty
                  )}
                >
                  {resolvedEmptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  className={cn(classNames?.row)}
                >
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "whitespace-nowrap border-b border-border px-3",
                        classNames?.cell,
                        cell.column.columnDef.meta?.cellClassName
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {enablePagination && (
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center justify-between gap-2 text-xs",
            classNames?.pagination
          )}
        >
          <div className="flex flex-wrap items-center gap-3">
            {/* <p
              className={cn(
                "text-muted-foreground",
                classNames?.paginationInfo
              )}
            >
              Menampilkan {firstRow}–{lastRow} of {rowCount} baris
            </p> */}
            <div
              className={cn(
                "flex items-center gap-2",
                classNames?.pageSize
              )}
            >
              <span className="text-muted-foreground whitespace-nowrap">
                {t("rowsPerPage")}
              </span>
              <Select
                value={String(pagination.pageSize)}
                onValueChange={(value) => {
                  if (value) table.setPageSize(Number(value))
                }}
              >
                <SelectTrigger
                  aria-label={t("rowsPerPage")}
                  className={cn("w-fit bg-background", classNames?.pageSizeSelect)}
                >
                  <SelectValue>
                    {(value) => String(value ?? pagination.pageSize)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="p-1">
                  {resolvedPageSizeOptions.map((size) => (
                    <SelectItem
                      key={size}
                      value={String(size)}
                      className="text-muted-foreground data-[selected]:text-foreground data-[highlighted]:text-foreground"
                    >
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div
            className={cn(
              "flex items-center gap-2",
              classNames?.paginationControls
            )}
          >
            <span className="text-muted-foreground">
              {t("pageInfo", { page: pageCount === 0 ? 0 : pageIndex + 1, total: pageCount })}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("previousPage")}
              className={cn(classNames?.paginationButton)}
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("nextPage")}
              className={cn(classNames?.paginationButton)}
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
