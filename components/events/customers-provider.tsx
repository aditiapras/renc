"use client"

import * as React from "react"

import { useCustomers as useConvexCustomers } from "@/lib/convex-data"
import { mutate } from "@/lib/convex-client"
import { api } from "@/convex/_generated/api"
import type { Customer } from "@/lib/dummy-data/types"

type CustomersContextValue = {
  customers: Customer[]
  addCustomer: (customer: Customer) => Promise<void>
}

const CustomersContext = React.createContext<CustomersContextValue | null>(null)

export function CustomersProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const customers = useConvexCustomers()

  const value = React.useMemo<CustomersContextValue>(
    () => ({
      customers,
      addCustomer: async (customer) => {
        await mutate(api.customers.create, {
          id: customer.id,
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          address: customer.address,
          avatarUrl: customer.avatarUrl,
        })
      },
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
