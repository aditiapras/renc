import { getTranslations } from "next-intl/server"
import {
  ReportAssetsSection,
  ReportBalanceSheetSection,
  ReportBalancesSection,
  ReportCashFlowSection,
  ReportEventsSection,
  ReportProfitLossSection,
} from "@/components/reports/reports-sections"
import { ReportExportButton } from "@/components/reports/report-export"
import { PeriodSelectBar } from "@/components/common/period-select"
import { TabbedPage } from "@/components/common/tabbed-page"

export default async function Page() {
  const t = await getTranslations("reports.page")
  return (
    <TabbedPage
      title={t("title")}
      description={t("description")}
      defaultTab="events"
      headerExtra={<PeriodSelectBar />}
      tabs={[
        {
          value: "events",
          label: t("tabs.events"),
          content: <ReportEventsSection />,
          action: <ReportExportButton kind="events" />,
        },
        {
          value: "balances",
          label: t("tabs.balances"),
          content: <ReportBalancesSection />,
          action: <ReportExportButton kind="aging" />,
        },
        {
          value: "profit-loss",
          label: t("tabs.profitLoss"),
          content: <ReportProfitLossSection />,
          action: <ReportExportButton kind="profit-loss" />,
        },
        {
          value: "balance-sheet",
          label: t("tabs.balanceSheet"),
          content: <ReportBalanceSheetSection />,
          action: <ReportExportButton kind="balance-sheet" />,
        },
        {
          value: "cash-flow",
          label: t("tabs.cashFlow"),
          content: <ReportCashFlowSection />,
          action: <ReportExportButton kind="cash-flow" />,
        },
        {
          value: "assets",
          label: t("tabs.assets"),
          content: <ReportAssetsSection />,
          action: <ReportExportButton kind="assets" />,
        },
      ]}
    />
  )
}
