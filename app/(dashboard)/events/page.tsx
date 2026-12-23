import { CreateCustomerDialogButton } from "@/components/forms/create-customer-dialog"
import { CustomersProvider } from "@/components/events/customers-provider"
import { CustomersTable, EventsTable } from "@/components/events/events-table"
import { EventFormSheet } from "@/components/forms/forms"
import { TabbedPage } from "@/components/common/tabbed-page"

export default function Page() {
  return (
    <CustomersProvider>
      <TabbedPage
        title="Event"
        description="Kelola daftar event wedding/engagement dan master data pelanggan."
        defaultTab="events"
        tabs={[
          {
            value: "events",
            label: "Semua Event",
            content: <EventsTable />,
            action: <EventFormSheet />,
          },
          {
            value: "customers",
            label: "Pelanggan",
            content: <CustomersTable />,
            action: <CreateCustomerDialogButton />,
          },
        ]}
      />
    </CustomersProvider>
  )
}
