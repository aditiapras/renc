import { getTranslations } from "next-intl/server"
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

export default async function Page() {
  const t = await getTranslations("purchasing.page")
  return (
    <TabbedPage
      title={t("title")}
      description={t("description")}
      defaultTab="overview"
      tabs={[
        {
          value: "overview",
          label: t("tabs.overview"),
          content: <PurchasingOverviewSection />,
          hideTabHeader: true,
        },
        {
          value: "orders",
          label: t("tabs.orders"),
          content: <PurchaseOrdersTable />,
          action: (
            <PurchaseOrderFormSheet
              trigger={
                <SectionAction icon={ShoppingCart}>
                  {t("actions.createOrder")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "receipts",
          label: t("tabs.receipts"),
          content: <ReceiptsTable />,
          action: (
            <ReceiptFormSheet
              trigger={
                <SectionAction icon={Receipt}>
                  {t("actions.recordReceipt")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "rentals",
          label: t("tabs.rentals"),
          content: <RentalsTable />,
          action: (
            <RentalFormSheet
              trigger={
                <SectionAction icon={Truck}>{t("actions.createRental")}</SectionAction>
              }
            />
          ),
        },
        {
          value: "vendors",
          label: t("tabs.vendors"),
          content: <VendorsTable />,
          action: (
            <VendorFormDialog
              trigger={
                <SectionAction icon={UserPlus}>{t("actions.addVendor")}</SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
