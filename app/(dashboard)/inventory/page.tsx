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
  ItemFormSheet,
  MovementFormSheet,
  OpnameFormSheet,
  WarehouseMovementSheet,
} from "@/components/forms/forms"

export default function Page() {
  return (
    <TabbedPage
      title="Inventory"
      description="Pengelolaan bahan habis pakai (consumables), mutasi stok, stok opname, dan tampilan gudang/lapangan."
      defaultTab="overview"
      tabs={[
        {
          value: "overview",
          label: "Ringkasan",
          content: <InventoryOverviewSection />,
          action: <MovementFormSheet />,
        },
        {
          value: "items",
          label: "Barang (SKU)",
          content: <InventoryItemsTable />,
          action: <ItemFormSheet />,
        },
        {
          value: "movements",
          label: "Mutasi Stok",
          content: <InventoryMovementsTable />,
          action: <MovementFormSheet />,
        },
        {
          value: "opname",
          label: "Stok Opname",
          content: <InventoryOpnameSection />,
          action: <OpnameFormSheet />,
        },
        {
          value: "warehouse",
          label: "Gudang / Lapangan",
          content: <InventoryWarehouseSection />,
          action: <WarehouseMovementSheet />,
        },
      ]}
    />
  )
}
