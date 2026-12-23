"use client"

import * as React from "react"

import { customers as initialCustomers } from "@/lib/dummy-data/master"
import type { Customer } from "@/lib/dummy-data/types"

type CustomersContextValue = {
  customers: Customer[]
  addCustomer: (customer: Customer) => void
}

const CustomersContext = React.createContext<CustomersContextValue | null>(null)

export function CustomersProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [customers, setCustomers] = React.useState<Customer[]>(initialCustomers)

  const value = React.useMemo<CustomersContextValue>(
    () => ({
      customers,
      addCustomer: (customer) =>
        setCustomers((prev) => [...prev, customer]),
    }),
    [customers]
  )

  return (
    <CustomersContext.Provider value={value}>
      {children}
    </CustomersContext.Provider>
  )
}

export function useCustomers() {
  const context = React.useContext(CustomersContext)
  if (!context) {
    throw new Error("useCustomers harus dipakai di dalam CustomersProvider")
  }
  return context
}
