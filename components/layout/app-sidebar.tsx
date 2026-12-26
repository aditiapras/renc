"use client"

import * as React from "react"
import { Suspense } from "react"

import { SidebarNav } from "@/components/layout/sidebar-nav"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
} from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="default">
              <span className="hidden font-poppins text-xl font-medium group-data-[collapsible=icon]:block text-center">
                R
              </span>
              <div className="flex items-center px-2 group-data-[collapsible=icon]:justify-center">
                <h1 className="font-poppins text-xl font-medium group-data-[collapsible=icon]:hidden">
                  Rencana
                  <span className="font-light text-muted-foreground">
                    Dekorasi
                  </span>
                </h1>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <Suspense fallback={null}>
          <SidebarNav />
        </Suspense>
      </SidebarContent>
      <SidebarRail />
    </Sidebar >
  )
}
