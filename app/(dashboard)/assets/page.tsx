import { AssetsTable } from "@/components/assets/assets-tables"
import {
  AssetCostRecoverySection,
  AssetDepreciationSection,
  AssetMaintenanceSection,
  AssetReservationsSection,
} from "@/components/assets/assets-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import { CalendarPlus, Coins, Plus, Target, Wrench } from "lucide-react"

import {
  AssetFormSheet,
  DepreciationDialog,
  MaintenanceFormSheet,
  RecoveryTargetSheet,
  ReservationFormSheet,
} from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"

export default function Page() {
  return (
    <TabbedPage
      title="Assets"
      description="Manage reusable assets (hybrid serial units and lots), reservations, maintenance, depreciation, and cost recovery."
      defaultTab="list"
      tabs={[
        {
          value: "list",
          label: "Asset List",
          content: <AssetsTable />,
          action: (
            <AssetFormSheet
              trigger={<SectionAction icon={Plus}>Add Asset</SectionAction>}
            />
          ),
        },
        {
          value: "reservations",
          label: "Reservations",
          content: <AssetReservationsSection />,
          action: (
            <ReservationFormSheet
              trigger={
                <SectionAction icon={CalendarPlus}>
                  Create Reservation
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "maintenance",
          label: "Maintenance",
          content: <AssetMaintenanceSection />,
          action: (
            <MaintenanceFormSheet
              trigger={
                <SectionAction icon={Wrench}>
                  Schedule Maintenance
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "depreciation",
          label: "Depreciation",
          content: <AssetDepreciationSection />,
          action: (
            <DepreciationDialog
              trigger={
                <SectionAction icon={Coins}>
                  Run Depreciation
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "cost-recovery",
          label: "Cost Recovery",
          content: <AssetCostRecoverySection />,
          action: (
            <RecoveryTargetSheet
              trigger={
                <SectionAction icon={Target}>
                  Set Recovery Target
                </SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
