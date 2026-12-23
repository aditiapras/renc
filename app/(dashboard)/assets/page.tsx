import { AssetsTable } from "@/components/assets/assets-tables"
import {
  AssetCostRecoverySection,
  AssetDepreciationSection,
  AssetMaintenanceSection,
  AssetReservationsSection,
} from "@/components/assets/assets-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import {
  AssetFormSheet,
  DepreciationDialog,
  MaintenanceFormSheet,
  RecoveryTargetSheet,
  ReservationFormSheet,
} from "@/components/forms/forms"

export default function Page() {
  return (
    <TabbedPage
      title="Aset"
      description="Pengelolaan aset reusable (hybrid unit serial & kelompok/lot), reservasi, perawatan, penyusutan, dan cost recovery."
      defaultTab="list"
      tabs={[
        {
          value: "list",
          label: "Daftar Aset",
          content: <AssetsTable />,
          action: <AssetFormSheet />,
        },
        {
          value: "reservations",
          label: "Reservasi",
          content: <AssetReservationsSection />,
          action: <ReservationFormSheet />,
        },
        {
          value: "maintenance",
          label: "Perawatan",
          content: <AssetMaintenanceSection />,
          action: <MaintenanceFormSheet />,
        },
        {
          value: "depreciation",
          label: "Penyusutan",
          content: <AssetDepreciationSection />,
          action: <DepreciationDialog />,
        },
        {
          value: "cost-recovery",
          label: "Cost Recovery",
          content: <AssetCostRecoverySection />,
          action: <RecoveryTargetSheet />,
        },
      ]}
    />
  )
}
