"use client"

import * as React from "react"
import { useQueryState } from "nuqs"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type EventV2Tab = {
  value: string
  label: string
  content: React.ReactNode
}

export function EventV2Tabs({
  tabs,
  defaultTab,
}: {
  tabs: EventV2Tab[]
  defaultTab: string
}) {
  const [tab, setTab] = useQueryState("tabs", { defaultValue: defaultTab })
  const activeTab = tabs.some((item) => item.value === tab) ? tab : defaultTab

  return (
    <Tabs value={activeTab} onValueChange={(value) => void setTab(value)}>
      <TabsList variant="muted" className="h-auto max-w-full flex-wrap">
        {tabs.map((item) => (
          <TabsTrigger key={item.value} value={item.value}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((item) => (
        <TabsContent key={item.value} value={item.value} className="mt-4">
          {item.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
