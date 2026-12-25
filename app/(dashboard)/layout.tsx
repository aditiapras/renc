import * as React from "react"
import { Suspense } from "react"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { DashboardHeader } from "@/components/layout/dashboard-header"
import { PageContainer } from "@/components/layout/page-container"
import { RoleProvider } from "@/components/layout/role-provider"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <RoleProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <DashboardHeader />
          <Suspense fallback={null}>
            <PageContainer>{children}</PageContainer>
          </Suspense>
        </SidebarInset>
      </SidebarProvider>
    </RoleProvider>
  )
}
