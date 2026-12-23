import {
  PurchaseOrdersTable,
  ReceiptsTable,
  RentalsTable,
  VendorsTable,
} from "@/components/purchasing/purchasing-tables"
import { PurchasingOverviewSection } from "@/components/purchasing/purchasing-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import {
  PurchaseOrderFormSheet,
  ReceiptFormSheet,
  RentalFormSheet,
  VendorFormDialog,
} from "@/components/forms/forms"

export default function Page() {
  return (
    <TabbedPage
      title="Pembelian & Vendor"
      description="Kelola pembelian barang/jasa, penerimaan parsial, rental barang vendor, dan master vendor."
      defaultTab="overview"
      tabs={[
        {
          value: "overview",
          label: "Ringkasan",
          content: <PurchasingOverviewSection />,
          action: <PurchaseOrderFormSheet />,
        },
        {
          value: "orders",
          label: "Pesanan",
          content: <PurchaseOrdersTable />,
          action: <PurchaseOrderFormSheet />,
        },
        {
          value: "receipts",
          label: "Penerimaan",
          content: <ReceiptsTable />,
          action: <ReceiptFormSheet />,
        },
        {
          value: "rentals",
          label: "Rental",
          content: <RentalsTable />,
          action: <RentalFormSheet />,
        },
        {
          value: "vendors",
          label: "Vendor",
          content: <VendorsTable />,
          action: <VendorFormDialog />,
        },
      ]}
    />
  )
}
