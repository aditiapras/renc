"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { useQueryState } from "nuqs"
import { cn } from "cn"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type TabbedPageTab = {
  value: string
  label: string
  description?: string
  title?: string
  content?: React.ReactNode
  action?: React.ReactNode
  hideTabHeader?: boolean
}

export type TabbedPageProps = {
  title: string
  description?: string
  tabs: TabbedPageTab[]
  defaultTab: string
  headerExtra?: React.ReactNode
  action?: React.ReactNode
  topContent?: React.ReactNode
  headerClassName?: string
}

function TabbedPageInner({
  title,
  description,
  tabs,
  defaultTab,
  headerExtra,
  action,
  topContent,
  headerClassName,
}: TabbedPageProps) {
  const t = useTranslations("common")
  const [tab, setTab] = useQueryState("tabs", { defaultValue: defaultTab })
  const activeTab = tabs.some((item) => item.value === tab) ? tab : defaultTab
  const activeTabConfig = tabs.find((item) => item.value === activeTab)

  return (
    <div className="flex flex-1 flex-col gap-4 mt-8">
      {topContent}
      <div className={cn("flex items-start justify-between gap-3", headerClassName)}>
        <div className="min-w-0">
          <h1 className="font-poppins text-2xl">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
          {headerExtra && <div className="mt-4">{headerExtra}</div>}
        </div>
        {action && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {action}
          </div>
        )}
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
          <TabsContent key={item.value} value={item.value} className="mt-4">
            {item.hideTabHeader ? (
              item.content ?? (
                <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  {item.description ??
                    t("tabPlaceholder", { label: item.label, title })}
                </div>
              )
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-medium">
                    {item.title ?? item.label}
                  </p>
                  {item.action}
                </div>
                {item.content ?? (
                  <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                    {item.description ??
                      t("tabPlaceholder", { label: item.label, title })}
                  </div>
                )}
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
