"use client"

import * as React from "react"
import { useQuery } from "convex/react"
import { useTranslations } from "next-intl"
import { Plus, Save, Trash2 } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SimpleTable } from "@/components/common/simple-table"
import { api } from "@/convex/_generated/api"
import { errorMessage, mutate } from "@/lib/convex-client"
import { formatIDR } from "@/lib/format"
import type { DividendFrequency, DividendOwner, OpexMode } from "@/lib/dummy-data/types"

type PolicyView = {
  enabled: boolean
  frequency: DividendFrequency
  coverageMonths: number
  billDueDays: number
  minCashReserve: number
  monthlyOpexEstimate: number
  opexMode?: OpexMode
  owners: DividendOwner[]
  prerequisites: { hppJournalFix: boolean; auth: boolean; met: boolean; forced?: boolean }
}

function usePolicyLabels() {
  const t = useTranslations("settings.dividends")
  const frequencyLabel = (value: DividendFrequency) =>
    value === "monthly"
      ? t("frequencyMonthly")
      : value === "quarterly"
        ? t("frequencyQuarterly")
        : t("frequencyYearly")
  return { t, frequencyLabel }
}

export function SettingsDividendSection() {
  const { t, frequencyLabel } = usePolicyLabels()
  const policy = useQuery(api.dividends.getPolicy, {}) as PolicyView | undefined

  if (!policy) {
    return <p className="text-sm text-muted-foreground">…</p>
  }

  const rows = [
    {
      key: "enabled",
      label: t("enabled"),
      value: policy.enabled ? t("enabledOn") : t("enabledOff"),
    },
    { key: "frequency", label: t("frequency"), value: frequencyLabel(policy.frequency) },
    {
      key: "coverage",
      label: t("coverageMonths"),
      value: String(policy.coverageMonths),
    },
    { key: "billDueDays", label: t("billDueDays"), value: String(policy.billDueDays) },
    {
      key: "reserve",
      label: t("minCashReserve"),
      value: formatIDR(policy.minCashReserve),
    },
    {
      key: "opexMode",
      label: t("opexMode"),
      value:
        (policy.opexMode ?? "auto") === "auto" ? t("opexModeAuto") : t("opexModeManual"),
    },
    {
      key: "opex",
      label: t("monthlyOpexEstimate"),
      value: formatIDR(policy.monthlyOpexEstimate),
    },
  ]

  const totalPct = policy.owners.reduce((total, owner) => total + owner.pct, 0)

  const prerequisites = policy.prerequisites

  return (
    <div className="flex flex-col gap-4">
      {!prerequisites.met && (
        <Alert variant="warning">
          <AlertTitle>{t("prerequisitesTitle")}</AlertTitle>
          <AlertDescription>
            <p>{t("prerequisites")}</p>
            <p className="mt-1">
              {t("prerequisiteHpp")}: {prerequisites.hppJournalFix ? "✓" : "belum"} ·{" "}
              {t("prerequisiteAuth")}: {prerequisites.auth ? "✓" : "belum"}
            </p>
          </AlertDescription>
        </Alert>
      )}
      {prerequisites.forced && (
        <Alert variant="warning">
          <AlertTitle>{t("forceTitle")}</AlertTitle>
          <AlertDescription>{t("forceDescription")}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{t("title")}</p>
        <p className="text-xs text-muted-foreground">{t("description")}</p>
        <SimpleTable
          rows={rows}
          getRowKey={(row) => row.key}
          enableRowSelection={false}
          columns={[
            { key: "label", header: "", cell: (row) => row.label },
            { key: "value", header: "", cell: (row) => row.value },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{t("owners")}</p>
        <SimpleTable
          rows={policy.owners}
          getRowKey={(row, index) => `${row.name}-${index}`}
          enableRowSelection={false}
          columns={[
            { key: "name", header: t("ownerName"), cell: (row) => row.name },
            {
              key: "pct",
              header: t("ownerPct"),
              cell: (row) => `${row.pct}%`,
              className: "text-right tabular-nums",
            },
          ]}
        />
        <p className="text-xs text-muted-foreground">
          {t("ownerTotal", { total: totalPct })}
        </p>
      </div>
    </div>
  )
}

type PolicyDraft = {
  enabled: "true" | "false"
  frequency: DividendFrequency
  coverageMonths: string
  billDueDays: string
  minCashReserve: string
  monthlyOpexEstimate: string
  opexMode: OpexMode
  owners: DividendOwner[]
}

function draftFromPolicy(policy: PolicyView): PolicyDraft {
  return {
    enabled: policy.enabled ? "true" : "false",
    frequency: policy.frequency,
    coverageMonths: String(policy.coverageMonths),
    billDueDays: String(policy.billDueDays),
    minCashReserve: String(policy.minCashReserve),
    monthlyOpexEstimate: String(policy.monthlyOpexEstimate),
    opexMode: policy.opexMode ?? "auto",
    owners: policy.owners.map((owner) => ({ ...owner })),
  }
}

export function DividendPolicySheet({ trigger }: { trigger: React.ReactNode }) {
  const policy = useQuery(api.dividends.getPolicy, {}) as PolicyView | undefined
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <span className="contents" onClick={() => setOpen(true)}>
        {trigger}
      </span>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-lg">
          {policy ? (
            <PolicyForm policy={policy} onDone={() => setOpen(false)} />
          ) : (
            <p className="p-4 text-sm text-muted-foreground">…</p>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}

function PolicyForm({
  policy,
  onDone,
}: {
  policy: PolicyView
  onDone: () => void
}) {
  const { t, frequencyLabel } = usePolicyLabels()
  const tCommon = useTranslations("common.form")
  const [draft, setDraft] = React.useState<PolicyDraft>(() => draftFromPolicy(policy))
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const prerequisites = policy.prerequisites

  const patch = (next: Partial<PolicyDraft>) =>
    setDraft((current) => ({ ...current, ...next }))

  const updateOwner = (index: number, ownerPatch: Partial<DividendOwner>) => {
    setDraft((current) => ({
      ...current,
      owners: current.owners.map((owner, i) =>
        i === index ? { ...owner, ...ownerPatch } : owner
      ),
    }))
  }

  const { enabled, frequency, coverageMonths, billDueDays, minCashReserve, opexMode, owners } =
    draft
  const monthlyOpexEstimate = draft.monthlyOpexEstimate
  const totalPct = owners.reduce((total, owner) => total + (Number(owner.pct) || 0), 0)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const opexValue = Number(monthlyOpexEstimate) || 0
    if (owners.length === 0) return setError(t("errors.owners"))
    if (owners.some((owner) => !owner.name.trim())) return setError(t("errors.name"))
    if (owners.some((owner) => !(Number(owner.pct) > 0))) return setError(t("errors.pct"))
    if (Math.abs(totalPct - 100) > 0.001) return setError(t("errors.total"))
    if (!Number.isInteger(Number(coverageMonths)) || Number(coverageMonths) < 1) {
      return setError(t("errors.coverage"))
    }
    if (!(Number(billDueDays) >= 0)) return setError(t("errors.billDue"))
    if (!(Number(minCashReserve) >= 0)) return setError(t("errors.reserve"))
    if (enabled === "true" && opexMode === "manual" && !(opexValue > 0)) {
      return setError(t("errors.opex"))
    }
    if (enabled === "true" && !prerequisites.met) {
      return setError(t("errors.prerequisites"))
    }

    setError(null)
    setSubmitting(true)
    try {
      await mutate(api.dividends.setDividendPolicy, {
        enabled: enabled === "true",
        frequency,
        coverageMonths: Number(coverageMonths),
        billDueDays: Number(billDueDays),
        minCashReserve: Number(minCashReserve),
        monthlyOpexEstimate: opexValue,
        opexMode,
        owners: owners.map((owner) => ({ name: owner.name.trim(), pct: Number(owner.pct) })),
      })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex h-full min-h-0 flex-col">
      <SheetHeader>
        <SheetTitle>{t("formTitle")}</SheetTitle>
        <SheetDescription>{t("formDescription")}</SheetDescription>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto px-4 py-2">
        <FieldGroup className="gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel>{t("enabled")}</FieldLabel>
              <Select
                value={enabled}
                onValueChange={(next) => patch({ enabled: next === "true" ? "true" : "false" })}
              >
                <SelectTrigger className="w-full bg-background">
                  <SelectValue>
                    {(selected) => (selected === "true" ? t("enabledOn") : t("enabledOff"))}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="p-1">
                  <SelectItem value="true" disabled={!prerequisites.met}>
                    {t("enabledOn")}
                  </SelectItem>
                  <SelectItem value="false">{t("enabledOff")}</SelectItem>
                </SelectContent>
              </Select>
              {!prerequisites.met && (
                <p className="text-xs text-muted-foreground">{t("prerequisitesHint")}</p>
              )}
            </Field>
            <Field>
              <FieldLabel>{t("frequency")}</FieldLabel>
              <Select
                value={frequency}
                onValueChange={(next) =>
                  patch({ frequency: (String(next ?? "quarterly") as DividendFrequency) })
                }
              >
                <SelectTrigger className="w-full bg-background">
                  <SelectValue>
                    {(selected) => frequencyLabel(String(selected ?? frequency) as DividendFrequency)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="p-1">
                  {(["monthly", "quarterly", "yearly"] as DividendFrequency[]).map((value) => (
                    <SelectItem key={value} value={value}>
                      {frequencyLabel(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="dp-coverage">{t("coverageMonths")}</FieldLabel>
              <Input
                id="dp-coverage"
                type="number"
                min={1}
                value={coverageMonths}
                onChange={(event) => patch({ coverageMonths: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="dp-bill-due">{t("billDueDays")}</FieldLabel>
              <Input
                id="dp-bill-due"
                type="number"
                min={0}
                value={billDueDays}
                onChange={(event) => patch({ billDueDays: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="dp-reserve">{t("minCashReserve")}</FieldLabel>
              <Input
                id="dp-reserve"
                type="number"
                min={0}
                value={minCashReserve}
                onChange={(event) => patch({ minCashReserve: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel>{t("opexMode")}</FieldLabel>
              <Select
                value={opexMode}
                onValueChange={(next) =>
                  patch({ opexMode: next === "manual" ? "manual" : "auto" })
                }
              >
                <SelectTrigger className="w-full bg-background">
                  <SelectValue>
                    {(selected) =>
                      String(selected ?? opexMode) === "manual"
                        ? t("opexModeManual")
                        : t("opexModeAuto")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="p-1">
                  <SelectItem value="auto">{t("opexModeAuto")}</SelectItem>
                  <SelectItem value="manual">{t("opexModeManual")}</SelectItem>
                </SelectContent>
              </Select>
              {opexMode === "auto" && (
                <p className="text-xs text-muted-foreground">{t("opexAutoHint")}</p>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor="dp-opex">{t("monthlyOpexEstimate")}</FieldLabel>
              <Input
                id="dp-opex"
                type="number"
                min={0}
                value={monthlyOpexEstimate}
                onChange={(event) => patch({ monthlyOpexEstimate: event.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t("opexManualHint")}</p>
            </Field>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">{t("owners")}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => patch({ owners: [...owners, { name: "", pct: 0 }] })}
              >
                <Plus />
                {t("addOwner")}
              </Button>
            </div>
            {owners.map((owner, index) => (
              <div key={index} className="grid grid-cols-[1fr_110px_auto] items-end gap-2">
                <Field>
                  <FieldLabel htmlFor={`dp-owner-name-${index}`}>{t("ownerName")}</FieldLabel>
                  <Input
                    id={`dp-owner-name-${index}`}
                    value={owner.name}
                    onChange={(event) => updateOwner(index, { name: event.target.value })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`dp-owner-pct-${index}`}>{t("ownerPct")}</FieldLabel>
                  <Input
                    id={`dp-owner-pct-${index}`}
                    type="number"
                    min={0}
                    max={100}
                    value={String(owner.pct)}
                    onChange={(event) =>
                      updateOwner(index, { pct: Number(event.target.value) || 0 })
                    }
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("removeOwner")}
                  disabled={owners.length <= 1}
                  onClick={() =>
                    patch({ owners: owners.filter((_, i) => i !== index) })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              {t("ownerTotal", { total: totalPct })}
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>{t("errorTitle")}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </FieldGroup>
      </div>
      <SheetFooter className="border-t">
        <SheetClose render={<Button variant="outline" type="button" />}>
          {t("cancel")}
        </SheetClose>
        <Button type="submit" disabled={submitting}>
          <Save />
          {submitting ? tCommon("saving") : t("save")}
        </Button>
      </SheetFooter>
    </form>
  )
}
