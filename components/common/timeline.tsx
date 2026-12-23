import * as React from "react"
import { cn } from "cn"

export type TimelineItem = {
  id: string
  title: string
  description?: string
  time?: React.ReactNode
  icon?: React.ReactNode
  tone?: "solid" | "outline"
}

export type TimelineProps = {
  items: TimelineItem[]
  className?: string
}

export function Timeline({ items, className }: TimelineProps) {
  return (
    <ol className={cn("flex flex-col", className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1

        return (
          <li
            key={item.id}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            <div className="relative flex w-8 shrink-0 justify-center">
              <span
                className={cn(
                  "z-10 flex size-8 shrink-0 items-center justify-center rounded-full border [&_svg]:size-4",
                  item.tone === "outline"
                    ? "border-border bg-background text-foreground"
                    : "border-transparent bg-foreground text-background"
                )}
              >
                {item.icon}
              </span>
              {!isLast && (
                <span className="absolute top-8 -bottom-6 left-1/2 w-px -translate-x-1/2 bg-border" />
              )}
            </div>

            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm font-semibold leading-snug">{item.title}</p>
              {item.description && (
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              )}
              {item.time && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {item.time}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
