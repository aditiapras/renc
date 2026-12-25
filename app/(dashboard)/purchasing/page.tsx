import {
  PurchaseOrdersTable,
  ReceiptsTable,
  RentalsTable,
  VendorsTable,
} from "@/components/purchasing/purchasing-tables"
import { PurchasingOverviewSection } from "@/components/purchasing/purchasing-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import { Plus, Receipt, ShoppingCart, Truck, UserPlus } from "lucide-react"

import {
  PurchaseOrderFormSheet,
  ReceiptFormSheet,
  RentalFormSheet,
  VendorFormDialog,
} from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"

export default function Page() {
  return (
    <TabbedPage
      title="Purchasing & Vendors"
      description="Manage goods and service purchases, partial receipts, vendor rentals, and vendor master data."
      defaultTab="overview"
      tabs={[
        {
          value: "overview",
          label: "Overview",
          content: <PurchasingOverviewSection />,
          hideTabHeader: true,
        },
        {
          value: "orders",
          label: "Orders",
          content: <PurchaseOrdersTable />,
          action: (
            <PurchaseOrderFormSheet
              trigger={
                <SectionAction icon={ShoppingCart}>
                  Create Order
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "receipts",
          label: "Receipts",
          content: <ReceiptsTable />,
          action: (
            <ReceiptFormSheet
              trigger={
                <SectionAction icon={Receipt}>
                  Record Receipt
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "rentals",
          label: "Rentals",
          content: <RentalsTable />,
          action: (
            <RentalFormSheet
              trigger={
                <SectionAction icon={Truck}>Create Rental</SectionAction>
              }
            />
          ),
        },
        {
          value: "vendors",
          label: "Vendors",
          content: <VendorsTable />,
          action: (
            <VendorFormDialog
              trigger={
                <SectionAction icon={UserPlus}>Add Vendor</SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
