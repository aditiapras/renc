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

export default function Page() {
  return (
    <TabbedPage
      title="Finance"
      description="Review and posting queue, cash and bank transactions, receivables and deposits, payables and deposits, reconciliation, journals, and period close."
      defaultTab="overview"
      headerExtra={<PeriodSelectBar />}
      tabs={[
        {
          value: "overview",
          label: "Overview",
          content: <FinanceOverviewSection />,
          action: (
            <TransactionFormSheet
              trigger={
                <SectionAction icon={Plus}>Record Transaction</SectionAction>
              }
            />
          ),
        },
        {
          value: "transactions",
          label: "Transactions",
          content: <FinanceTransactionsTable />,
          action: (
            <TransactionFormSheet
              trigger={
                <SectionAction icon={Plus}>Record Transaction</SectionAction>
              }
            />
          ),
        },
        {
          value: "receivables",
          label: "Receivables & DP",
          content: <ReceivablesSection />,
          action: (
            <PaymentAllocationSheet
              trigger={
                <SectionAction icon={Wallet}>
                  Allocate Payment
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "payables",
          label: "Payables & Deposits",
          content: <PayablesSection />,
          action: (
            <div className="flex items-center gap-2">
              <VendorPaymentDialog
                trigger={
                  <SectionAction icon={Wallet}>
                    Record Vendor Payment
                  </SectionAction>
                }
              />
              <VendorBillFormSheet
                trigger={
                  <SectionAction icon={Plus}>
                    Record Vendor Bill
                  </SectionAction>
                }
              />
            </div>
          ),
        },
        {
          value: "reconciliation",
          label: "Reconciliation",
          content: <ReconciliationSection />,
          action: (
            <BankImportDialog
              trigger={
                <SectionAction icon={Upload}>
                  Import Bank Statement (CSV)
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "journals",
          label: "Journals",
          content: <JournalsTable />,
          action: (
            <ManualJournalSheet
              trigger={
                <SectionAction icon={Plus}>
                  Create Manual Journal
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "periods",
          label: "Periods",
          content: <PeriodsSection />,
          action: (
            <ClosePeriodDialog
              trigger={
                <SectionAction icon={Lock}>Close Period</SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
