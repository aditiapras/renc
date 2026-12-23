"use client"

import * as React from "react"
import { Suspense } from "react"

import { SidebarNav } from "@/components/layout/sidebar-nav"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarRail,
} from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu className="data-[sidebar=icon]:hidden">
          <div className="px-2">
            <h1 className="font-poppins font-medium text-xl">
              Rencana{" "}
              <span className="font-light text-muted-foreground">
                Dekorasi
              </span>
            </h1>
          </div>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <Suspense fallback={null}>
          <SidebarNav />
        </Suspense>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
