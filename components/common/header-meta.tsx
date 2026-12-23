import * as React from "react"
import { cn } from "cn"

export type HeaderMetaRow = {
  key?: string
  icon?: React.ElementType
  label?: string
  children: React.ReactNode
}

export function HeaderMeta({
  rows,
  className,
}: {
  rows: HeaderMetaRow[]
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {rows.map((row, index) => {
        const Icon = row.icon
        return (
          <div
            key={row.key ?? index}
            className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm"
          >
            {Icon && (
              <Icon className="size-4 shrink-0 text-muted-foreground" />
            )}
            {row.label && (
              <span className="text-muted-foreground">{row.label}</span>
            )}
            {row.children}
          </div>
        )
      })}
    </div>
  )
}
