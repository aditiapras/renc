import * as React from "react"
import { Suspense } from "react"
import { cookies } from "next/headers"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { DashboardHeader } from "@/components/layout/dashboard-header"
import { PageContainer } from "@/components/layout/page-container"
import { RoleProvider } from "@/components/layout/role-provider"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { SidebarRight } from "@/components/layout/sidebar-right"
import { SidebarRightProvider } from "@/components/layout/sidebar-right-provider"
import { ConvexDataProvider } from "@/lib/convex-data"

export const instant = false

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const defaultSidebarRightOpen =
    cookieStore.get("sidebar_right_state")?.value === "true"

  return (
    <ConvexDataProvider>
      <RoleProvider>
        <SidebarRightProvider defaultOpen={defaultSidebarRightOpen}>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              <DashboardHeader />
              <Suspense fallback={null}>
                <PageContainer>{children}</PageContainer>
              </Suspense>
            </SidebarInset>
            <SidebarRight />
          </SidebarProvider>
        </SidebarRightProvider>
      </RoleProvider>
    </ConvexDataProvider>
  )
}
