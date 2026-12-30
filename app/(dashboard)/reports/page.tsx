import {
  ReportAssetsSection,
  ReportBalanceSheetSection,
  ReportBalancesSection,
  ReportCashFlowSection,
  ReportEventsSection,
  ReportProfitLossSection,
} from "@/components/reports/reports-sections"
import { ReportExportButton } from "@/components/reports/report-export"
import { SectionAction } from "@/components/common/section-header"
import { PeriodSelectBar } from "@/components/common/period-select"
import { TabbedPage } from "@/components/common/tabbed-page"

export default function Page() {
  return (
    <TabbedPage
      title="Reports"
      description="Operational reports, event COGS, and business financial statements."
      defaultTab="events"
      headerExtra={<PeriodSelectBar />}
      tabs={[
        {
          value: "events",
          label: "By Event",
          content: <ReportEventsSection />,
          action: <ReportExportButton kind="events" />,
        },
        {
          value: "balances",
          label: "Aging",
          content: <ReportBalancesSection />,
          action: <ReportExportButton kind="aging" />,
        },
        {
          value: "profit-loss",
          label: "Profit & Loss",
          content: <ReportProfitLossSection />,
          action: <ReportExportButton kind="profit-loss" />,
        },
        {
          value: "balance-sheet",
          label: "Balance Sheet",
          content: <ReportBalanceSheetSection />,
          action: <ReportExportButton kind="balance-sheet" />,
        },
        {
          value: "cash-flow",
          label: "Cash Flow",
          content: <ReportCashFlowSection />,
          action: <ReportExportButton kind="cash-flow" />,
        },
        {
          value: "assets",
          label: "Assets & Recovery",
          content: <ReportAssetsSection />,
          action: <ReportExportButton kind="assets" />,
        },
      ]}
    />
  )
}
