import { getTranslations } from "next-intl/server"
import { CalendarPlus, UserPlus } from "lucide-react"

import { CreateCustomerDialogButton } from "@/components/forms/create-customer-dialog"
import { CustomersProvider } from "@/components/events/customers-provider"
import { CustomersTable, EventsTable } from "@/components/events/events-table"
import { EventFormSheet } from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"
import { TabbedPage } from "@/components/common/tabbed-page"

export default async function Page() {
  const t = await getTranslations("events.page")
  return (
    <CustomersProvider>
      <TabbedPage
        title={t("title")}
        description={t("description")}
        defaultTab="events"
        tabs={[
          {
            value: "events",
            label: t("tabs.all"),
            content: <EventsTable />,
            action: (
            <EventFormSheet
              trigger={
                <SectionAction icon={CalendarPlus}>
                  {t("createEvent")}
                </SectionAction>
              }
            />
          ),
          },
          {
            value: "customers",
            label: t("tabs.customers"),
            content: <CustomersTable />,
            action: (
            <CreateCustomerDialogButton
              trigger={
                <SectionAction icon={UserPlus}>
                  {t("addCustomer")}
                </SectionAction>
              }
            />
          ),
          },
        ]}
      />
    </CustomersProvider>
  )
}
