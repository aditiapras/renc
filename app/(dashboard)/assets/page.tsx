import { AssetsTable } from "@/components/assets/assets-tables"
import {
  AssetCostRecoverySection,
  AssetDepreciationSection,
  AssetMaintenanceSection,
  AssetReservationsSection,
} from "@/components/assets/assets-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import { PeriodSelectBar } from "@/components/common/period-select"
import { CalendarPlus, Coins, Plus, Target, Wrench } from "lucide-react"

import {
  AssetFormSheet,
  AssetImportDialog,
  DepreciationDialog,
  MaintenanceFormSheet,
  RecoveryTargetSheet,
  AssetUsageFormSheet,
} from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"

export default function Page() {
  return (
    <TabbedPage
      title="Assets"
      description="Manage reusable assets (hybrid serial units and lots), reservations, maintenance, depreciation, and cost recovery."
      defaultTab="list"
      headerExtra={<PeriodSelectBar />}
      tabs={[
        {
          value: "list",
          label: "Asset List",
          content: <AssetsTable />,
          action: (
            <div className="flex items-center gap-2">
              <AssetImportDialog />
              <AssetFormSheet
                trigger={<SectionAction icon={Plus}>Add Asset</SectionAction>}
              />
            </div>
          ),
        },
        {
          value: "reservations",
          label: "Reservation & Usage",
          content: <AssetReservationsSection />,
          action: (
            <AssetUsageFormSheet
              trigger={
                <SectionAction icon={CalendarPlus}>
                  Add Asset Usage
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
