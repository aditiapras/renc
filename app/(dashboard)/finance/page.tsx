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
import {
  BankImportDialog,
  ClosePeriodDialog,
  ManualJournalSheet,
  PaymentAllocationSheet,
  TransactionFormSheet,
  VendorBillFormSheet,
} from "@/components/forms/forms"

export default function Page() {
  return (
    <TabbedPage
      title="Finance"
      description="Antrean review/posting, transaksi kas/bank, piutang & DP, utang & deposit, rekonsiliasi, jurnal, dan tutup periode."
      defaultTab="overview"
      tabs={[
        {
          value: "overview",
          label: "Ringkasan",
          content: <FinanceOverviewSection />,
          action: <TransactionFormSheet />,
        },
        {
          value: "transactions",
          label: "Transaksi",
          content: <FinanceTransactionsTable />,
          action: <TransactionFormSheet />,
        },
        {
          value: "receivables",
          label: "Piutang & DP",
          content: <ReceivablesSection />,
          action: <PaymentAllocationSheet />,
        },
        {
          value: "payables",
          label: "Utang & Deposit",
          content: <PayablesSection />,
          action: <VendorBillFormSheet />,
        },
        {
          value: "reconciliation",
          label: "Rekonsiliasi",
          content: <ReconciliationSection />,
          action: <BankImportDialog />,
        },
        {
          value: "journals",
          label: "Jurnal",
          content: <JournalsTable />,
          action: <ManualJournalSheet />,
        },
        {
          value: "periods",
          label: "Periode",
          content: <PeriodsSection />,
          action: <ClosePeriodDialog />,
        },
      ]}
    />
  )
}
