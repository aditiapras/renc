import * as React from "react"
import { cn } from "cn"

import { Card, CardContent } from "@/components/ui/card"

export type StatCardProps = {
  title: string
  value: React.ReactNode
  description?: React.ReactNode
  icon?: React.ElementType
  className?: string
  iconClassName?: string
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  className,
  iconClassName,
}: StatCardProps) {
  return (
    <Card className={cn("py-0", className)}>
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="font-poppins text-2xl leading-tight font-medium tracking-tight">
            {value}
          </p>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-5",
              iconClassName
            )}
          >
            <Icon />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
