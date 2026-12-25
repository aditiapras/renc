"use client"

import {
  Boxes,
  ClipboardCheck,
  Package,
  Ruler,
  Truck,
  Type,
  Wallet,
  Wrench,
} from "lucide-react"

import {
  EditableCurrencyCell,
  EditableNumberCell,
  EditableStatusCell,
  EditableTable,
  EditableTextCell,
  type EditableTableColumn,
} from "@/components/common/editable-table"
import type { EventRequirement } from "@/lib/dummy-data/types"

type RequirementTableProps = {
  rows: EventRequirement[]
}

const typeOptions = [
  {
    label: "Asset",
    value: "asset",
    variant: "secondary-indigo" as const,
    icon: <Boxes className="size-3" />,
  },
  {
    label: "Consumable",
    value: "consumable",
    variant: "secondary-sky" as const,
    icon: <Package className="size-3" />,
  },
  {
    label: "Rental",
    value: "rental",
    variant: "secondary-violet" as const,
    icon: <Truck className="size-3" />,
  },
  {
    label: "Service",
    value: "service",
    variant: "secondary-teal" as const,
    icon: <Wrench className="size-3" />,
  },
]

const requirementColumns: EditableTableColumn<EventRequirement>[] = [
  {
    id: "item",
    header: "Item",
    icon: Type,
    width: "w-48",
    cell: (row, update) => (
      <EditableTextCell
        value={row.name}
        onChange={(value) => update({ name: value })}
      />
    ),
  },
  {
    id: "type",
    header: "Type",
    icon: Boxes,
    width: "w-36",
    cell: (row, update) => (
      <EditableStatusCell
        value={row.type}
        onValueChange={(value) =>
          update({ type: value as EventRequirement["type"] })
        }
        options={typeOptions}
        placeholder="Select type"
      />
    ),
  },
  {
    id: "plannedQty",
    header: "Planned",
    icon: Package,
    width: "w-28",
    align: "right",
    cell: (row, update) => (
      <EditableNumberCell
        value={row.plannedQty}
        onChange={(value) => update({ plannedQty: value })}
      />
    ),
  },
  {
    id: "actualQty",
    header: "Actual",
    icon: ClipboardCheck,
    width: "w-28",
    align: "right",
    cell: (row, update) => (
      <EditableNumberCell
        value={row.actualQty}
        onChange={(value) => update({ actualQty: value })}
      />
    ),
  },
  {
    id: "unit",
    header: "Unit",
    icon: Ruler,
    width: "w-28",
    cell: (row, update) => (
      <EditableTextCell
        value={row.unit}
        onChange={(value) => update({ unit: value })}
      />
    ),
  },
  {
    id: "unitCost",
    header: "Unit Cost",
    icon: Wallet,
    width: "w-36",
    align: "right",
    cell: (row, update) => (
      <EditableCurrencyCell
        value={row.unitCost ?? 0}
        onChange={(value) => update({ unitCost: value })}
      />
    ),
  },
]

export function EventRequirementTable({ rows }: RequirementTableProps) {
  return (
    <EditableTable
      rows={rows}
      getRowId={(row) => row.id}
      columns={requirementColumns}
      title="Requirements & Actuals"
      minWidth="880px"
      addLabel="Add Item"
      deleteLabel={(row) => row.name}
      createRow={() => ({
        id: `req${Date.now()}`,
        type: "consumable" as const,
        name: "New requirement",
        plannedQty: 0,
        actualQty: 0,
        unit: "unit",
        unitCost: 0,
      })}
    />
  )
}
