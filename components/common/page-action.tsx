import * as React from "react"
import Link from "next/link"

import { Button } from "@/components/ui/button"

export type PageActionProps = {
  children: React.ReactNode
  icon?: React.ElementType
}

export function PageActionButton({ children, icon: Icon }: PageActionProps) {
  return (
    <Button type="button">
      {Icon && <Icon />}
      {children}
    </Button>
  )
}

export function PageActionLink({
  href,
  children,
  icon: Icon,
}: PageActionProps & { href: string }) {
  return (
    <Button nativeButton={false} render={<Link href={href} />}>
      {Icon && <Icon />}
      {children}
    </Button>
  )
}
