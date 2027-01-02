"use client"

import * as React from "react"
import { useQuery } from "convex/react"
import { useTranslations } from "next-intl"
import { AlertTriangle, CalendarDays, Scale, TrendingUp, Wallet } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { SimpleTable } from "@/components/common/simple-table"
import { StatCard } from "@/components/common/stat-card"
import { StatusBadge } from "@/components/common/status-badge"
import { api } from "@/convex/_generated/api"
import { errorMessage, mutate } from "@/lib/convex-client"
import { formatDate, formatIDR } from "@/lib/format"
import { todayLocal } from "@/lib/period"
import { splitShares, type DividendFrequency, type DividendOwner } from "@/lib/dividend"
import type { DividendDecision, DividendShareLine } from "@/lib/dummy-data/types"

type ForecastMonth = {
  month: string
  receipts: number
  payments: number
  opex: number
  net: number
  balanceBeforeDividend: number
  balance: number
}

type DividendWarning =
  | { code: "no_pool" }
  | { code: "no_capacity" }
  | { code: "event_beyond_horizon"; eventCode: string; eventDate: string; contractValue: number }

type OpexInfo = {
  mode: "auto" | "manual"
  source: "auto" | "manual"
  monthly: number
  autoMonthly: number
  monthsUsed: number
}

type PreviewData = {
  asOf: string
  period: string
  periodStart: string
  periodEnd: string
  pool: { labaKumulatif: number; totalDividen: number; pool: number }
  kasTotal: number
  cashByAccount: Array<{ accountId: string; name: string; balance: number }>
  months: ForecastMonth[]
  dMax: number
  suggested: number
  shares: DividendShareLine[]
  warnings: DividendWarning[]
  opexInfo: OpexInfo
  policy: {
    enabled: boolean
    frequency: DividendFrequency
    coverageMonths: number
    billDueDays: number
    minCashReserve: number
    monthlyOpexEstimate: number
    owners: DividendOwner[]
  }
  decision: DividendDecision | null
  blockingDecision: DividendDecision | null
  periodDecision: DividendDecision | null
  cashAccounts: Array<{ id: string; name: string }>
  prerequisites: { hppJournalFix: boolean; auth: boolean; met: boolean; forced?: boolean }
}

function formatDividendPeriod(period: string, frequency: DividendFrequency): string {
  if (frequency === "monthly") {
    const [year, month] = period.split("-").map(Number)
    const names = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
    ]
    return `${names[(month || 1) - 1]} ${year}`
  }
  if (frequency === "quarterly") {
    const [year, quarter] = period.split("-Q")
    return `Q${quarter} ${year}`
  }
  return period
}

function shiftPeriod(period: string, frequency: DividendFrequency, steps: number): string {
  if (frequency === "monthly") {
    const [year, month] = period.split("-").map(Number)
    const date = new Date(Date.UTC(year, month - 1 + steps, 1))
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
  }
  if (frequency === "quarterly") {
    const [year, quarter] = period.split("-Q").map(Number)
    const index = year * 4 + (quarter - 1) + steps
    return `${Math.floor(index / 4)}-Q${(index % 4) + 1}`
  }
  return String(Number(period) + steps)
}

function periodChoices(
  frequency: DividendFrequency,
  anchor: string,
  decisions: DividendDecision[]
): string[] {
  const values = new Set<string>()
  for (let step = -6; step <= 3; step++) values.add(shiftPeriod(anchor, frequency, step))
  for (const decision of decisions) values.add(decision.period)
  return Array.from(values).sort().reverse()
}

export function DividendsSection() {
  const t = useTranslations("finance.dividends")
  const [selectedPeriod, setSelectedPeriod] = React.useState<string | undefined>(undefined)
  const preview = useQuery(api.dividends.dividendPreview, {
    period: selectedPeriod || undefined,
  }) as PreviewData | undefined
  const history = useQuery(api.dividends.dividendHistory, {}) as
    | DividendDecision[]
    | undefined
  const [error, setError] = React.useState<string | null>(null)

  if (!preview || !history) {
    return <p className="text-sm text-muted-foreground">…</p>
  }

  const { policy } = preview
  // Periode berjalan sesuai frekuensi kebijakan (acuan pilihan periode di UI).
  const anchor = todayLocal().slice(0, 7)
  const currentPeriod = (() => {
    if (policy.frequency === "monthly") return anchor
    if (policy.frequency === "quarterly") {
      const [year, month] = anchor.split("-").map(Number)
      return `${year}-Q${Math.floor((month - 1) / 3) + 1}`
    }
    return anchor.slice(0, 4)
  })()
  const options = periodChoices(policy.frequency, currentPeriod, history)
  const period = preview.period
  const blocking = preview.blockingDecision
  const periodDecision = preview.periodDecision

  const reserveLabel = formatIDR(policy.minCashReserve)

  return (
    <div className="flex flex-col gap-6">
      {!policy.enabled && (
        <Alert variant="warning">
          <AlertTriangle />
          <AlertTitle>{t("disabledTitle")}</AlertTitle>
          <AlertDescription>{t("disabledDescription")}</AlertDescription>
        </Alert>
      )}
      {!preview.prerequisites.met && (
        <Alert variant="info">
          <AlertTriangle />
          <AlertTitle>{t("prerequisitesTitle")}</AlertTitle>
          <AlertDescription>{t("prerequisites")}</AlertDescription>
        </Alert>
      )}
      {preview.prerequisites.forced && (
        <Alert variant="warning">
          <AlertTriangle />
          <AlertTitle>{t("forceTitle")}</AlertTitle>
          <AlertDescription>{t("forceDescription")}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-poppins text-base font-medium">{t("reviewTitle")}</p>
            <p className="text-xs text-muted-foreground">
              {t("periodRange", {
                start: formatDate(preview.periodStart),
                end: formatDate(preview.periodEnd),
              })}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="size-4" />
            <span className="sr-only sm:not-sr-only">{t("periodLabel")}</span>
            <Select
              value={period}
              onValueChange={(next) => {
                setError(null)
                setSelectedPeriod(String(next ?? period))
              }}
            >
              <SelectTrigger className="h-8 w-[170px] bg-background">
                <SelectValue>{(selected) => selected ?? formatDividendPeriod(period, policy.frequency)}</SelectValue>
              </SelectTrigger>
              <SelectContent className="p-1">
                {options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {formatDividendPeriod(option, policy.frequency)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title={t("poolLaba")}
            value={formatIDR(preview.pool.pool)}
            description={t("poolDescription")}
            icon={TrendingUp}
          />
          <StatCard
            title={t("kasTotal")}
            value={formatIDR(preview.kasTotal)}
            description={t("kasDescription", { date: formatDate(preview.asOf) })}
            icon={Wallet}
          />
          <StatCard
            title={t("dMax")}
            value={formatIDR(preview.dMax)}
            description={t("dMaxDescription", { reserve: reserveLabel })}
            icon={Scale}
          />
          <StatCard
            title={t("suggested")}
            value={formatIDR(preview.suggested)}
            description={t("suggestedDescription")}
            icon={CalendarDays}
          />
        </div>

        {preview.warnings.length > 0 && (
          <Alert variant="warning">
            <AlertTriangle />
            <AlertTitle>{t("forecastTitle", { months: policy.coverageMonths })}</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {preview.warnings.map((warning, index) => (
                  <li key={`${warning.code}-${index}`}>
                    {warning.code === "event_beyond_horizon" &&
                      t("warningBeyondHorizon", {
                        code: warning.eventCode,
                        date: formatDate(warning.eventDate),
                        contract: formatIDR(warning.contractValue),
                      })}
                    {warning.code === "no_pool" && t("warningNoPool")}
                    {warning.code === "no_capacity" && t("warningNoCapacity")}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {blocking && (
          <Alert variant="info">
            <AlertTitle>{t("blockedTitle", { period: blocking.period })}</AlertTitle>
            <AlertDescription>{t("forecastPeriod", { period })}</AlertDescription>
          </Alert>
        )}
        {!blocking && periodDecision?.status === "skipped" && (
          <Alert variant="info">
            <AlertTitle>{t("statusSkipped")}</AlertTitle>
            <AlertDescription>{t("skippedNote", { period })}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-2">
          <div>
            <p className="text-sm font-medium">
              {t("forecastTitle", { months: policy.coverageMonths })}
            </p>
            <p className="text-xs text-muted-foreground">
              {preview.opexInfo.source === "auto"
                ? t("opexAuto", {
                    months: preview.opexInfo.monthsUsed,
                    value: formatIDR(preview.opexInfo.monthly),
                  })
                : preview.opexInfo.mode === "auto"
                  ? t("opexFallback", { value: formatIDR(preview.opexInfo.monthly) })
                  : t("opexManual", { value: formatIDR(preview.opexInfo.monthly) })}
            </p>
          </div>
          <SimpleTable
            rows={preview.months}
            getRowKey={(row) => row.month}
            enableRowSelection={false}
            columns={[
              { key: "month", header: t("columns.month"), cell: (row) => row.month },
              {
                key: "receipts",
                header: t("columns.receipts"),
                cell: (row) => formatIDR(row.receipts),
                className: "text-right tabular-nums",
              },
              {
                key: "payments",
                header: t("columns.payments"),
                cell: (row) => formatIDR(row.payments),
                className: "text-right tabular-nums",
              },
              {
                key: "opex",
                header: t("columns.opex"),
                cell: (row) => formatIDR(row.opex),
                className: "text-right tabular-nums",
              },
              {
                key: "net",
                header: t("columns.net"),
                cell: (row) => formatIDR(row.net),
                className: "text-right tabular-nums",
              },
              {
                key: "balance",
                header: t("columns.balance"),
                cell: (row) => (
                  <span
                    className={
                      row.balance < policy.minCashReserve ? "text-red-600" : undefined
                    }
                  >
                    {formatIDR(row.balance)}
                  </span>
                ),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{t("sharesTitle")}</p>
          <SimpleTable
            rows={preview.shares}
            getRowKey={(row) => row.ownerName}
            enableRowSelection={false}
            columns={[
              { key: "owner", header: t("owner"), cell: (row) => row.ownerName },
              {
                key: "pct",
                header: t("pct"),
                cell: (row) => `${row.pct}%`,
                className: "text-right tabular-nums",
              },
              {
                key: "amount",
                header: t("amount"),
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!blocking && (
          <div className="flex flex-wrap items-center gap-2">
            <DistributeDividendDialog
              preview={preview}
              disabled={!policy.enabled}
              onError={setError}
              trigger={
                <Button type="button" disabled={!policy.enabled}>
                  {t("distribute")}
                </Button>
              }
            />
            <SkipPeriodDialog
              period={period}
              disabled={!policy.enabled}
              onError={setError}
              trigger={
                <Button type="button" variant="outline" disabled={!policy.enabled}>
                  {t("skip")}
                </Button>
              }
            />
          </div>
        )}

        {blocking && blocking.id !== periodDecision?.id && (
          <p className="text-xs text-muted-foreground">
            {t("forecastPeriod", { period })} · {t("decisionTotal")}:{" "}
            {formatIDR(blocking.totalAmount)} · {formatDate(blocking.date)}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div>
          <p className="font-poppins text-base font-medium">{t("historyTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("historyHint")}</p>
        </div>
        {history.length === 0 ? (
          <p className="rounded-lg border px-3 py-6 text-center text-sm text-muted-foreground">
            {t("historyEmpty")}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {history.map((entry) => (
              <DecisionCard
                key={entry.id}
                decision={entry}
                cashAccounts={preview.cashAccounts}
                frequency={policy.frequency}
                onError={setError}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function DecisionCard({
  decision,
  cashAccounts,
  frequency,
  onError,
}: {
  decision: DividendDecision
  cashAccounts: Array<{ id: string; name: string }>
  frequency: DividendFrequency
  onError: (message: string | null) => void
}) {
  const t = useTranslations("finance.dividends")
  const accountName =
    cashAccounts.find((account) => account.id === decision.accountId)?.name ??
    decision.accountId ??
    "-"
  return (
    <div className="rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-poppins text-base font-medium">
              {formatDividendPeriod(decision.period, frequency)}
            </p>
            <StatusBadge status={decision.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            {t("decisionDate")}: {formatDate(decision.date)} ·{" "}
            {t("decisionTotal")}: {formatIDR(decision.totalAmount)}
            {decision.accountId ? ` · ${t("decisionAccount")}: ${accountName}` : ""}
            {decision.force ? " · force" : ""}
          </p>
          {decision.notes && (
            <p className="text-xs text-muted-foreground">
              {t("decisionNotes")}: {decision.notes}
            </p>
          )}
          {(decision.reversalTransactionIds ?? []).length > 0 && (
            <p className="text-xs text-muted-foreground">
              Reversal {decision.reversalDate ? formatDate(decision.reversalDate) : ""}
              {decision.reversalNotes ? ` — ${decision.reversalNotes}` : ""}
            </p>
          )}
        </div>
        {decision.status === "distributed" && (
          <ReverseDividendDialog
            decision={decision}
            frequency={frequency}
            onError={onError}
            trigger={
              <Button type="button" variant="outline" size="sm">
                {t("reverse")}
              </Button>
            }
          />
        )}
      </div>
      {decision.shares.length > 0 && (
        <div className="mt-3">
          <SimpleTable
            rows={decision.shares}
            getRowKey={(row) => row.ownerName}
            enableRowSelection={false}
            columns={[
              { key: "owner", header: t("owner"), cell: (row) => row.ownerName },
              {
                key: "pct",
                header: t("pct"),
                cell: (row) => `${row.pct}%`,
                className: "text-right tabular-nums",
              },
              {
                key: "amount",
                header: t("amount"),
                cell: (row) => formatIDR(row.amount),
                className: "text-right tabular-nums",
              },
            ]}
          />
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {t("txCount", {
          count:
            decision.cashTransactionIds.length +
            (decision.reversalTransactionIds ?? []).length,
        })}
      </p>
    </div>
  )
}

function DistributeDividendDialog({
  preview,
  disabled,
  onError,
  trigger,
}: {
  preview: PreviewData
  disabled: boolean
  onError: (message: string | null) => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <span
        className="contents"
        onClick={() => {
          if (!disabled) setOpen(true)
        }}
      >
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          {/* Form mounting baru tiap dialog dibuka menyiapkan nilai awal tanpa effect. */}
          {open && (
            <DistributeDividendForm
              preview={preview}
              onDone={() => setOpen(false)}
              onError={onError}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function DistributeDividendForm({
  preview,
  onDone,
  onError,
}: {
  preview: PreviewData
  onDone: () => void
  onError: (message: string | null) => void
}) {
  const t = useTranslations("finance.dividends.distributeDialog")
  const tCommon = useTranslations("common.form")
  const [amount, setAmount] = React.useState(() =>
    preview.suggested > 0 ? String(preview.suggested) : ""
  )
  const [accountId, setAccountId] = React.useState(
    () =>
      preview.cashByAccount
        .filter((row) => row.balance > 0)
        .sort((a, b) => b.balance - a.balance)[0]?.accountId ?? ""
  )
  const [date, setDate] = React.useState(() => todayLocal())
  const [notes, setNotes] = React.useState("")
  const [force, setForce] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const numericAmount = Number(amount) || 0
  const overSuggested = numericAmount > preview.suggested + 0.005
  const shares = numericAmount > 0 ? splitShares(numericAmount, preview.policy.owners) : []

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    if (!(numericAmount > 0)) {
      setFormError(t("errorAmount"))
      return
    }
    setFormError(null)
    setSubmitting(true)
    onError(null)
    try {
      await mutate(api.dividends.decideDividend, {
        period: preview.period,
        action: "distribute",
        amount: numericAmount,
        accountId,
        date,
        notes: notes.trim() || undefined,
        force: overSuggested ? force : false,
        requestId: `div-${preview.period}-${Date.now()}`,
      })
      onDone()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <DialogHeader>
        <DialogTitle>{t("title", { period: preview.period })}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      <FieldGroup className="mt-4 gap-3">
        <Field>
          <FieldLabel htmlFor="div-amount">{t("amount")}</FieldLabel>
          <Input
            id="div-amount"
            type="number"
            min={0}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t("suggestedHint", { suggested: formatIDR(preview.suggested) })}
          </p>
        </Field>
        <Field>
          <FieldLabel>{t("account")}</FieldLabel>
          <Select value={accountId} onValueChange={(next) => setAccountId(String(next ?? ""))}>
            <SelectTrigger className="w-full bg-background">
              <SelectValue placeholder="—">
                {(selected) =>
                  preview.cashByAccount.find((row) => row.accountId === selected)?.name ??
                  "—"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="p-1">
              {preview.cashByAccount.map((row) => (
                <SelectItem key={row.accountId} value={row.accountId}>
                  {row.name} · {formatIDR(row.balance)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="div-date">{t("date")}</FieldLabel>
          <Input
            id="div-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="div-notes">{t("notes")}</FieldLabel>
          <Textarea
            id="div-notes"
            rows={2}
            value={notes}
            placeholder={t("notesPlaceholder")}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>
        {overSuggested && (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
            <p className="text-xs text-amber-800 dark:text-amber-300">
              {t("overSuggested", { suggested: formatIDR(preview.suggested) })}
            </p>
            <label className="flex items-start gap-2 text-sm">
              <Checkbox checked={force} onCheckedChange={(checked) => setForce(checked === true)} />
              <span>{t("force")}</span>
            </label>
            <p className="text-xs text-muted-foreground">{t("forceHint")}</p>
          </div>
        )}
        {shares.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("sharePreview", {
              shares: shares
                .map((share) => `${share.ownerName} ${formatIDR(share.amount)}`)
                .join(" · "),
            })}
          </p>
        )}
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
      </FieldGroup>
      <DialogFooter className="mt-4">
        <DialogClose render={<Button variant="outline" type="button" />}>
          {tCommon("cancel")}
        </DialogClose>
        <Button type="submit" disabled={submitting}>
          {submitting ? tCommon("saving") : t("submit")}
        </Button>
      </DialogFooter>
    </form>
  )
}

function SkipPeriodDialog({
  period,
  disabled,
  onError,
  trigger,
}: {
  period: string
  disabled: boolean
  onError: (message: string | null) => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <span
        className="contents"
        onClick={() => {
          if (!disabled) setOpen(true)
        }}
      >
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          {open && (
            <SkipPeriodForm
              period={period}
              onDone={() => setOpen(false)}
              onError={onError}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function SkipPeriodForm({
  period,
  onDone,
  onError,
}: {
  period: string
  onDone: () => void
  onError: (message: string | null) => void
}) {
  const t = useTranslations("finance.dividends.skipDialog")
  const tCommon = useTranslations("common.form")
  const [notes, setNotes] = React.useState("")
  const [formError, setFormError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setFormError(null)
    setSubmitting(true)
    onError(null)
    try {
      await mutate(api.dividends.decideDividend, {
        period,
        action: "skip",
        date: todayLocal(),
        notes: notes.trim() || undefined,
        requestId: `div-skip-${period}-${Date.now()}`,
      })
      onDone()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <DialogHeader>
        <DialogTitle>{t("title", { period })}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      <FieldGroup className="mt-4 gap-3">
        <Field>
          <FieldLabel htmlFor="div-skip-notes">{t("notes")}</FieldLabel>
          <Textarea
            id="div-skip-notes"
            rows={2}
            value={notes}
            placeholder={t("notesPlaceholder")}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
      </FieldGroup>
      <DialogFooter className="mt-4">
        <DialogClose render={<Button variant="outline" type="button" />}>
          {tCommon("cancel")}
        </DialogClose>
        <Button type="submit" disabled={submitting}>
          {submitting ? tCommon("saving") : t("submit")}
        </Button>
      </DialogFooter>
    </form>
  )
}

function ReverseDividendDialog({
  decision,
  frequency,
  onError,
  trigger,
}: {
  decision: DividendDecision
  frequency: DividendFrequency
  onError: (message: string | null) => void
  trigger: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <span className="contents" onClick={() => setOpen(true)}>
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          {open && (
            <ReverseDividendForm
              decision={decision}
              frequency={frequency}
              onDone={() => setOpen(false)}
              onError={onError}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function ReverseDividendForm({
  decision,
  frequency,
  onDone,
  onError,
}: {
  decision: DividendDecision
  frequency: DividendFrequency
  onDone: () => void
  onError: (message: string | null) => void
}) {
  const t = useTranslations("finance.dividends.reverseDialog")
  const tRoot = useTranslations("finance.dividends")
  const tCommon = useTranslations("common.form")
  const [date, setDate] = React.useState(() => todayLocal())
  const [notes, setNotes] = React.useState("")
  const [formError, setFormError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    if (!notes.trim()) {
      setFormError(t("notesRequired"))
      return
    }
    setFormError(null)
    setSubmitting(true)
    onError(null)
    try {
      await mutate(api.dividends.reverseDividend, {
        decisionId: decision.id,
        reversalDate: date,
        notes: notes.trim(),
        requestId: `div-rev-${decision.id}-${Date.now()}`,
      })
      onDone()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <DialogHeader>
        <DialogTitle>
          {tRoot("reversalTitle", {
            period: formatDividendPeriod(decision.period, frequency),
          })}
        </DialogTitle>
        <DialogDescription>{tRoot("reversalDescription")}</DialogDescription>
      </DialogHeader>
      <FieldGroup className="mt-4 gap-3">
        <Field>
          <FieldLabel htmlFor="div-rev-date">{t("date")}</FieldLabel>
          <Input
            id="div-rev-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="div-rev-notes">{t("notes")}</FieldLabel>
          <Textarea
            id="div-rev-notes"
            rows={2}
            value={notes}
            placeholder={t("notesPlaceholder")}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
      </FieldGroup>
      <DialogFooter className="mt-4">
        <DialogClose render={<Button variant="outline" type="button" />}>
          {tCommon("cancel")}
        </DialogClose>
        <Button type="submit" variant="destructive" disabled={submitting}>
          {submitting ? tCommon("saving") : t("submit")}
        </Button>
      </DialogFooter>
    </form>
  )
}
