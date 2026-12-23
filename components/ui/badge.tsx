import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import {
  getBadgeColorClasses,
  type BadgeColorVariant,
} from "@/components/ui/badge-colors"

const badgeBaseClass =
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!"

const badgeVariants = cva(badgeBaseClass, {
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
      primary: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
      secondary:
        "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
      destructive:
        "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
      outline:
        "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
      ghost:
        "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
      link: "text-primary underline-offset-4 hover:underline",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

export type BadgeVariant =
  | NonNullable<VariantProps<typeof badgeVariants>["variant"]>
  | BadgeColorVariant

export type BadgeProps = useRender.ComponentProps<"span"> & {
  variant?: BadgeVariant
  icon?: React.ReactNode
  iconPosition?: "start" | "end"
}

function Badge({
  className,
  variant = "default",
  icon,
  iconPosition = "start",
  render,
  children,
  ...props
}: BadgeProps) {
  const colorClasses = getBadgeColorClasses(variant)
  const variantClasses = colorClasses
    ? cn(badgeBaseClass, colorClasses)
    : badgeVariants({
        variant: variant as VariantProps<typeof badgeVariants>["variant"],
      })

  const iconElement = icon ? (
    <span
      data-icon={iconPosition === "end" ? "inline-end" : "inline-start"}
      className="inline-flex shrink-0 items-center [&_svg]:pointer-events-none [&_svg]:size-3!"
    >
      {icon}
    </span>
  ) : null

  const content = (
    <>
      {iconPosition === "start" && iconElement}
      {children}
      {iconPosition === "end" && iconElement}
    </>
  )

  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(variantClasses, className),
        children: content,
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
