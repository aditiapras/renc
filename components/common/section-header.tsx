import * as React from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"

export function SectionHeader({
  title,
  action,
  className,
}: {
  title: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <p className="text-base font-medium">{title}</p>
      {action}
    </div>
  )
}

export function SectionAction({
  children,
  icon: Icon,
  className,
  ...props
}: React.ComponentProps<typeof Button> & {
  icon?: React.ElementType
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="default"
      className={cn(
        "text-muted-foreground hover:text-foreground",
        className
      )}
      {...props}
    >
      {Icon && <Icon />}
      {children}
    </Button>
  )
}
