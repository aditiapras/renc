"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { cn } from "cn"

export function PageContainer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isFullWidth = /^\/events\/[^/]+-v2(?:\/|$)/.test(pathname)

  return (
    <div
      className={cn(
        "flex min-w-0 w-full flex-1 flex-col gap-4",
        isFullWidth ? "p-0" : "mx-auto max-w-7xl p-4"
      )}
    >
      {children}
    </div>
  )
}
