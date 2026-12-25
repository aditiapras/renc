"use client"

import * as React from "react"
import { UserPlus } from "lucide-react"

import { useCustomers } from "@/components/events/customers-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { uiAvatarUrl } from "@/lib/avatar"

export function CreateCustomerDialogButton({ trigger }: { trigger?: React.ReactNode }) {
  const { addCustomer } = useCustomers()
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [address, setAddress] = React.useState("")

  const resetForm = () => {
    setName("")
    setPhone("")
    setEmail("")
    setAddress("")
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return

    addCustomer({
      id: `cust${Date.now()}`,
      name: trimmedName,
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      avatarUrl: uiAvatarUrl(trimmedName),
    })
    resetForm()
    setOpen(false)
  }

  return (
    <>
      {trigger ? (
        <span className="contents" onClick={() => setOpen(true)}>
          {trigger}
        </span>
      ) : (
        <Button type="button" onClick={() => setOpen(true)}>
          <UserPlus />
          Add Customer
        </Button>
      )}

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen)
          if (!nextOpen) resetForm()
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Add Customer</DialogTitle>
              <DialogDescription>
                Add a new customer for a wedding or
                engagement event.
              </DialogDescription>
            </DialogHeader>

            <FieldGroup className="mt-4">
              <Field>
                <FieldLabel htmlFor="customer-name">Customer Name</FieldLabel>
                <Input
                  id="customer-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Andi & Sari"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-phone">Telepon</FieldLabel>
                <Input
                  id="customer-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="0812-0000-0000"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-email">Email</FieldLabel>
                <Input
                  id="customer-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-address">Alamat</FieldLabel>
                <Textarea
                  id="customer-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Customer address"
                  rows={3}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="mt-4">
              <DialogClose render={<Button variant="outline" type="button" />}>
                Cancel
              </DialogClose>
              <Button type="submit">Save Customer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
