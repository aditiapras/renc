import { Download } from "lucide-react"

import {
  ReportAssetsSection,
  ReportBalanceSheetSection,
  ReportBalancesSection,
  ReportCashFlowSection,
  ReportEventsSection,
  ReportInventorySection,
  ReportProfitLossSection,
} from "@/components/reports/reports-sections"
import { PageActionButton } from "@/components/common/page-action"
import { TabbedPage } from "@/components/common/tabbed-page"

export default function Page() {
  return (
    <TabbedPage
      title="Laporan"
      description="Laporan operasional, HPP per event, posisi inventory, dan laporan keuangan bisnis."
      defaultTab="events"
      tabs={[
        {
          value: "events",
          label: "Per Event",
          content: <ReportEventsSection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Laporan Event
            </PageActionButton>
          ),
        },
        {
          value: "inventory",
          label: "Inventory",
          content: <ReportInventorySection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Posisi Inventory
            </PageActionButton>
          ),
        },
        {
          value: "balances",
          label: "Umur Saldo",
          content: <ReportBalancesSection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Umur Saldo
            </PageActionButton>
          ),
        },
        {
          value: "profit-loss",
          label: "Laba Rugi",
          content: <ReportProfitLossSection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Laba Rugi
            </PageActionButton>
          ),
        },
        {
          value: "balance-sheet",
          label: "Posisi Keuangan",
          content: <ReportBalanceSheetSection />,
          action: (
            <PageActionButton icon={Download}>Ekspor Neraca</PageActionButton>
          ),
        },
        {
          value: "cash-flow",
          label: "Arus Kas",
          content: <ReportCashFlowSection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Arus Kas
            </PageActionButton>
          ),
        },
        {
          value: "assets",
          label: "Aset & Recovery",
          content: <ReportAssetsSection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Laporan Aset
            </PageActionButton>
          ),
        },
      ]}
    />
  )
}
