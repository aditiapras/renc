"use client"

import * as React from "react"
import { ConvexProvider } from "convex/react"

import { getConvexClient } from "@/lib/convex-client"

export function ConvexClientProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(() => getConvexClient())
  return <ConvexProvider client={client}>{children}</ConvexProvider>
}
