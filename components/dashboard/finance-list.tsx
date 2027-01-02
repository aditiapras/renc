"use client"

import { useDb } from "@/lib/convex-data"
import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import {
  ArrowDown,
  ArrowUp,
  CirclePlus,
  MoreVertical,
  Receipt,
  Wallet,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "cn"
import type { CashTransaction } from "@/lib/dummy-data/types"
import { formatCompactIDR, formatDate, formatPeriod } from "@/lib/format"
import { StatusBadge } from "@/components/common/status-badge"

const statusLabels: Record<CashTransaction["status"], string> = {
  posted: "Posted",
  draft: "Draft",
  needs_review: "Needs Review",
  reversed: "Reversed",
}

const statusStyles: Record<CashTransaction["status"], string> = {
  posted: "bg-emerald-500",
  draft: "bg-muted-foreground/40",
  needs_review: "bg-amber-500",
  reversed: "bg-red-500",
}

function useFinanceListData() {
  const db = useDb()
  const getCashAccountById = (id: string) => db.cashAccounts.find((account) => account.id === id)
  return { ...db, getCashAccountById }
}

function isIncomeTransaction(type: CashTransaction["type"]) {
  return type === "receipt" || type === "capital" || type === "dividend_reversal"
}

export type FinanceListProps = {
  readOnly?: boolean
  /** Filter bulan aktif "YYYY-MM". Kosong = semua transaksi. */
  period?: string
}

export function FinanceList({ readOnly = false, period }: FinanceListProps) {
  const { cashTransactions, events, getCashAccountById } = useFinanceListData()
  const t = useTranslations("dashboard.financeList")
  const tCommon = useTranslations("common")
  const tType = useTranslations("common.txType")
  const [selected, setSelected] = React.useState<Record<string, boolean>>({})
  const items = cashTransactions
    // Tampilkan transaksi Posted dan Reversed agar status pembalikan terlihat
    // (transaksi reversed tetap jejak audit, bukan dihapus).
    .filter(
      (transaction) =>
        transaction.status === "posted" || transaction.status === "reversed"
    )
    .filter((transaction) => !period || transaction.date.slice(0, 7) === period)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  if (items.length === 0) {
    return (
      <p className="rounded-lg border px-3 py-6 text-center text-sm text-muted-foreground">
        {t("empty", {
          period: period ? formatPeriod(period) : tCommon("thisPeriod"),
        })}
      </p>
    )
  }

  return (
    <div className="flex flex-col">
      {items.map((item) => {
        const isIncome = isIncomeTransaction(item.type)
        const account = getCashAccountById(item.accountId)
        const event = item.eventId
          ? events.find((entry) => entry.id === item.eventId)
          : undefined
        const amount = `${isIncome ? "+" : "-"}${formatCompactIDR(item.amount)}`

        return (
          <div
            key={item.id}
            className="group flex items-center border-b border-border transition-colors last:border-b-0 hover:bg-muted/50"
          >
            <div className="flex w-10 shrink-0 items-center py-2.5 pl-2">
              <Checkbox
                aria-label={tCommon("selectRow")}
                className="cursor-pointer align-middle"
                checked={Boolean(selected[item.id])}
                onCheckedChange={(checked) =>
                  setSelected((prev) => {
                    const next = { ...prev }
                    if (checked) next[item.id] = true
                    else delete next[item.id]
                    return next
                  })
                }
              />
            </div>

            <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-2">
              <div className="flex size-10 shrink-0 items-center justify-center">
                {isIncome ? (
                  <ArrowDown className="size-3.5 text-emerald-600" />
                ) : (
                  <ArrowUp className="size-3.5 text-red-600" />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  href="/finance?tabs=transactions"
                  className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {item.description}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {item.counterparty ?? account?.name ?? "-"}
                </p>
              </div>
            </div>

            <div className="hidden w-52 shrink-0 items-center gap-2 px-2 py-2.5 md:flex">
              <StatusBadge status={item.status} />
              <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {tType(item.type)}
              </span>
              {event && (
                <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {event.code}
                </span>
              )}
            </div>

            <div className="hidden w-36 shrink-0 items-center gap-1.5 px-2 py-2.5 text-sm text-muted-foreground lg:flex">
              <Receipt className="size-4 shrink-0" />
              <span >{formatDate(item.date)}</span>
            </div>

            <div className="hidden w-28 shrink-0 items-center gap-1.5 px-2 py-2.5 text-sm text-muted-foreground xl:flex">
              <Wallet className="size-4 shrink-0" />
              <span >{account?.name ?? "-"}</span>
            </div>

            <div className="flex w-32 shrink-0 items-center justify-end px-2 py-2.5">
              <p
                className={cn(
                  "text-right text-sm font-medium tabular-nums",
                  isIncome ? "text-emerald-600" : "text-red-600"
                )}
              >
                {amount}
              </p>
            </div>

            <div className="flex w-24 shrink-0 items-center justify-end gap-1 px-2 py-2.5">
              {!readOnly && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("addActionAria", { description: item.description })}
                >
                  <CirclePlus />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label={`${tCommon("menu")} ${item.description}`}
              >
                <MoreVertical />
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
