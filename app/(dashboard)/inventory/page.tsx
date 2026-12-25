import {
  InventoryMovementsTable,
  InventoryItemsTable,
} from "@/components/inventory/inventory-tables"
import {
  InventoryOpnameSection,
  InventoryOverviewSection,
  InventoryWarehouseSection,
} from "@/components/inventory/inventory-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import {
  ClipboardCheck,
  Package,
  Plus,
} from "lucide-react"

import {
  ItemFormSheet,
  MovementFormSheet,
  OpnameFormSheet,
  WarehouseMovementSheet,
} from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"

export default function Page() {
  return (
    <TabbedPage
      title="Inventory"
      description="Manage consumables, stock movements, stock counts, and warehouse and field views."
      defaultTab="overview"
      tabs={[
        {
          value: "overview",
          label: "Overview",
          content: <InventoryOverviewSection />,
          hideTabHeader: true,
        },
        {
          value: "items",
          label: "Items (SKU)",
          content: <InventoryItemsTable />,
          action: (
            <ItemFormSheet
              trigger={<SectionAction icon={Plus}>Add SKU</SectionAction>}
            />
          ),
        },
        {
          value: "movements",
          label: "Stock Movements",
          content: <InventoryMovementsTable />,
          action: (
            <MovementFormSheet
              trigger={
                <SectionAction icon={Plus}>Record Movement</SectionAction>
              }
            />
          ),
        },
        {
          value: "opname",
          label: "Stock Count",
          content: <InventoryOpnameSection />,
          action: (
            <OpnameFormSheet
              trigger={
                <SectionAction icon={ClipboardCheck}>
                  Start Stock Count
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "warehouse",
          label: "Warehouse / Field",
          content: <InventoryWarehouseSection />,
          action: (
            <WarehouseMovementSheet
              trigger={
                <SectionAction icon={Package}>
                  Record Item Out
                </SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
