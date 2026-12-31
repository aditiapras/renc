"use client"

import { CalendarDays } from "lucide-react"
import { useTranslations } from "next-intl"
import { useQueryState } from "nuqs"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatPeriod } from "@/lib/format"
import { isPeriod, periodOptions, resolvePeriod } from "@/lib/period"
import { useDb } from "@/lib/convex-data"

export function useReportPeriod() {
  const db = useDb()
  const [requested, setRequested] = useQueryState("period")
  const period = isPeriod(requested) ? requested : resolvePeriod(db)
  return {
    period,
    options: periodOptions(db),
    setPeriod: (next: string) => void setRequested(next),
  }
}

export function PeriodSelect({
  period,
  options,
  onChange,
}: {
  period: string
  options: string[]
  onChange: (period: string) => void
}) {
  const t = useTranslations("common")
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      <CalendarDays className="size-4" />
      <span className="sr-only sm:not-sr-only">{t("period")}</span>
      <Select value={period} onValueChange={(next) => onChange(String(next ?? period))}>
        <SelectTrigger className="h-8 w-[170px] bg-background">
          <SelectValue>{(selected) => (isPeriod(String(selected)) ? formatPeriod(String(selected)) : period)}</SelectValue>
        </SelectTrigger>
        <SelectContent className="p-1">
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {formatPeriod(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  )
}

export function PeriodSelectBar() {
  const { period, options, setPeriod } = useReportPeriod()
  return <PeriodSelect period={period} options={options} onChange={setPeriod} />
}
