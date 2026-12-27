"use client"

import * as React from "react"

import { updateCollection, useCollection } from "@/lib/store"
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
  const customers = useCollection("customers")

  const value = React.useMemo<CustomersContextValue>(
    () => ({
      customers,
      addCustomer: (customer) =>
        updateCollection("customers", (rows) => [...rows, customer]),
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
    throw new Error("useCustomers must be used inside CustomersProvider")
  }
  return context
}
