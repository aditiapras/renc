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
import { SectionAction } from "@/components/common/section-header"
import { TabbedPage } from "@/components/common/tabbed-page"

export default function Page() {
  return (
    <TabbedPage
      title="Reports"
      description="Operational reports, event COGS, inventory position, and business financial statements."
      defaultTab="events"
      tabs={[
        {
          value: "events",
          label: "By Event",
          content: <ReportEventsSection />,
          action: (
            <SectionAction icon={Download}>
              Export Event Report
            </SectionAction>
          ),
        },
        {
          value: "inventory",
          label: "Inventory",
          content: <ReportInventorySection />,
          action: (
            <SectionAction icon={Download}>
              Export Inventory Position
            </SectionAction>
          ),
        },
        {
          value: "balances",
          label: "Aging",
          content: <ReportBalancesSection />,
          action: (
            <SectionAction icon={Download}>
              Export Aging Report
            </SectionAction>
          ),
        },
        {
          value: "profit-loss",
          label: "Profit & Loss",
          content: <ReportProfitLossSection />,
          action: (
            <SectionAction icon={Download}>
              Export Profit & Loss
            </SectionAction>
          ),
        },
        {
          value: "balance-sheet",
          label: "Balance Sheet",
          content: <ReportBalanceSheetSection />,
          action: (
            <SectionAction icon={Download}>Export Balance Sheet</SectionAction>
          ),
        },
        {
          value: "cash-flow",
          label: "Cash Flow",
          content: <ReportCashFlowSection />,
          action: (
            <SectionAction icon={Download}>
              Export Cash Flow
            </SectionAction>
          ),
        },
        {
          value: "assets",
          label: "Assets & Recovery",
          content: <ReportAssetsSection />,
          action: (
            <SectionAction icon={Download}>
              Export Asset Report
            </SectionAction>
          ),
        },
      ]}
    />
  )
}
