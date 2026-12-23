"use client"

import * as React from "react"
import { useQueryState } from "nuqs"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type TabbedPageTab = {
  value: string
  label: string
  description?: string
  content?: React.ReactNode
  action?: React.ReactNode
}

export type TabbedPageProps = {
  title: string
  description?: string
  tabs: TabbedPageTab[]
  defaultTab: string
  headerExtra?: React.ReactNode
  action?: React.ReactNode
  topContent?: React.ReactNode
}

function TabbedPageInner({
  title,
  description,
  tabs,
  defaultTab,
  headerExtra,
  action,
  topContent,
}: TabbedPageProps) {
  const [tab, setTab] = useQueryState("tabs", { defaultValue: defaultTab })
  const activeTab = tabs.some((item) => item.value === tab) ? tab : defaultTab
  const activeTabConfig = tabs.find((item) => item.value === activeTab)

  return (
    <div className="flex flex-1 flex-col gap-6 mt-16">
      {topContent}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-poppins text-2xl">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
          {headerExtra && <div className="mt-2">{headerExtra}</div>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {action}
          {activeTabConfig?.action}
        </div>
      </div>
      <Tabs value={activeTab} onValueChange={(value) => void setTab(value)}>
        <TabsList variant="muted" className="h-auto max-w-full flex-wrap">
          {tabs.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((item) => (
          <TabsContent key={item.value} value={item.value} className="mt-2">
            {item.content ?? (
              <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                {item.description ??
                  `Konten ${item.label} untuk ${title} siap diisi pada tahap berikutnya.`}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

export function TabbedPage(props: TabbedPageProps) {
  return (
    <React.Suspense fallback={null}>
      <TabbedPageInner {...props} />
    </React.Suspense>
  )
}
