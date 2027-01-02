import { getTranslations } from "next-intl/server"
import {
  FinanceTransactionsTable,
  JournalsTable,
} from "@/components/finance/finance-tables"
import {
  FinanceOverviewSection,
  PayablesSection,
  PeriodsSection,
  ReceivablesSection,
  ReconciliationSection,
} from "@/components/finance/finance-sections"
import { DividendsSection } from "@/components/finance/dividend-sections"
import { TabbedPage } from "@/components/common/tabbed-page"
import { PeriodSelectBar } from "@/components/common/period-select"
import { Lock, Plus, Upload, Wallet } from "lucide-react"

import {
  BankImportDialog,
  ClosePeriodDialog,
  ManualJournalSheet,
  PaymentAllocationSheet,
  TransactionFormSheet,
  VendorBillFormSheet,
  VendorPaymentDialog,
} from "@/components/forms/forms"
import { SectionAction } from "@/components/common/section-header"

export default async function Page() {
  const t = await getTranslations("finance.page")
  return (
    <TabbedPage
      title={t("title")}
      description={t("description")}
      defaultTab="overview"
      headerExtra={<PeriodSelectBar />}
      tabs={[
        {
          value: "overview",
          label: t("tabs.overview"),
          content: <FinanceOverviewSection />,
          action: (
            <TransactionFormSheet
              trigger={
                <SectionAction icon={Plus}>{t("actions.recordTransaction")}</SectionAction>
              }
            />
          ),
        },
        {
          value: "transactions",
          label: t("tabs.transactions"),
          content: <FinanceTransactionsTable />,
          action: (
            <TransactionFormSheet
              trigger={
                <SectionAction icon={Plus}>{t("actions.recordTransaction")}</SectionAction>
              }
            />
          ),
        },
        {
          value: "receivables",
          label: t("tabs.receivables"),
          content: <ReceivablesSection />,
          action: (
            <PaymentAllocationSheet
              trigger={
                <SectionAction icon={Wallet}>
                  {t("actions.allocatePayment")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "payables",
          label: t("tabs.payables"),
          content: <PayablesSection />,
          action: (
            <div className="flex items-center gap-2">
              <VendorPaymentDialog
                trigger={
                  <SectionAction icon={Wallet}>
                    {t("actions.recordVendorPayment")}
                  </SectionAction>
                }
              />
              <VendorBillFormSheet
                trigger={
                  <SectionAction icon={Plus}>
                    {t("actions.recordVendorBill")}
                  </SectionAction>
                }
              />
            </div>
          ),
        },
        {
          value: "reconciliation",
          label: t("tabs.reconciliation"),
          content: <ReconciliationSection />,
          action: (
            <BankImportDialog
              trigger={
                <SectionAction icon={Upload}>
                  {t("actions.importBankStatement")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "journals",
          label: t("tabs.journals"),
          content: <JournalsTable />,
          action: (
            <ManualJournalSheet
              trigger={
                <SectionAction icon={Plus}>
                  {t("actions.createManualJournal")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "periods",
          label: t("tabs.periods"),
          content: <PeriodsSection />,
          action: (
            <ClosePeriodDialog
              trigger={
                <SectionAction icon={Lock}>{t("actions.closePeriod")}</SectionAction>
              }
            />
          ),
        },
        {
          value: "dividends",
          label: t("tabs.dividends"),
          content: <DividendsSection />,
        },
      ]}
    />
  )
}
