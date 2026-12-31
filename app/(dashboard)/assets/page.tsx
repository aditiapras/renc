import { getTranslations } from "next-intl/server"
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

export default async function Page() {
  const t = await getTranslations("assets.page")
  return (
    <TabbedPage
      title={t("title")}
      description={t("description")}
      defaultTab="list"
      headerExtra={<PeriodSelectBar />}
      tabs={[
        {
          value: "list",
          label: t("tabs.list"),
          content: <AssetsTable />,
          action: (
            <div className="flex items-center gap-2">
              <AssetImportDialog />
              <AssetFormSheet
                trigger={<SectionAction icon={Plus}>{t("actions.addAsset")}</SectionAction>}
              />
            </div>
          ),
        },
        {
          value: "reservations",
          label: t("tabs.reservations"),
          content: <AssetReservationsSection />,
          action: (
            <AssetUsageFormSheet
              trigger={
                <SectionAction icon={CalendarPlus}>
                  {t("actions.addUsage")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "maintenance",
          label: t("tabs.maintenance"),
          content: <AssetMaintenanceSection />,
          action: (
            <MaintenanceFormSheet
              trigger={
                <SectionAction icon={Wrench}>
                  {t("actions.scheduleMaintenance")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "depreciation",
          label: t("tabs.depreciation"),
          content: <AssetDepreciationSection />,
          action: (
            <DepreciationDialog
              trigger={
                <SectionAction icon={Coins}>
                  {t("actions.runDepreciation")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "cost-recovery",
          label: t("tabs.costRecovery"),
          content: <AssetCostRecoverySection />,
          action: (
            <RecoveryTargetSheet
              trigger={
                <SectionAction icon={Target}>
                  {t("actions.setRecoveryTarget")}
                </SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
