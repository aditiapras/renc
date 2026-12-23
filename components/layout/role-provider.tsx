"use client"

import * as React from "react"

import type { UserRole } from "@/lib/dummy-data/types"

export const roleLabels: Record<UserRole, string> = {
  owner: "Pemilik",
  event_admin: "Admin Event",
  warehouse: "Gudang / Lapangan",
  finance: "Finance",
  auditor: "Pembaca / Auditor",
}

type RoleContextValue = {
  role: UserRole
  setRole: (role: UserRole) => void
}

const RoleContext = React.createContext<RoleContextValue | null>(null)

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = React.useState<UserRole>("owner")

  const value = React.useMemo(() => ({ role, setRole }), [role])

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>
}

export function useRole() {
  const context = React.useContext(RoleContext)
  if (!context) {
    throw new Error("useRole harus dipakai di dalam RoleProvider")
  }
  return context
}
