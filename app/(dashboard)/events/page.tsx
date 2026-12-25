import { CalendarPlus, UserPlus } from "lucide-react"

import { CreateCustomerDialogButton } from "@/components/forms/create-customer-dialog"
import { CustomersProvider } from "@/components/events/customers-provider"
import { CustomersTable, EventsTable } from "@/components/events/events-table"
import { EventFormSheet } from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"
import { TabbedPage } from "@/components/common/tabbed-page"

export default function Page() {
  return (
    <CustomersProvider>
      <TabbedPage
        title="Event"
        description="Manage wedding and engagement events and customer master data."
        defaultTab="events"
        tabs={[
          {
            value: "events",
            label: "All Events",
            content: <EventsTable />,
            action: (
            <EventFormSheet
              trigger={
                <SectionAction icon={CalendarPlus}>
                  Create Event
                </SectionAction>
              }
            />
          ),
          },
          {
            value: "customers",
            label: "Customers",
            content: <CustomersTable />,
            action: (
            <CreateCustomerDialogButton
              trigger={
                <SectionAction icon={UserPlus}>
                  Add Customer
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
