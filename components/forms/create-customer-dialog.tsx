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

export function CreateCustomerDialogButton() {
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
      <Button type="button" onClick={() => setOpen(true)}>
        <UserPlus />
        Tambah Pelanggan
      </Button>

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
              <DialogTitle>Tambah Pelanggan</DialogTitle>
              <DialogDescription>
                Masukkan data pelanggan baru untuk event wedding atau
                engagement.
              </DialogDescription>
            </DialogHeader>

            <FieldGroup className="mt-4">
              <Field>
                <FieldLabel htmlFor="customer-name">Nama Pelanggan</FieldLabel>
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
                  placeholder="nama@example.com"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-address">Alamat</FieldLabel>
                <Textarea
                  id="customer-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Alamat pelanggan"
                  rows={3}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="mt-4">
              <DialogClose render={<Button variant="outline" type="button" />}>
                Batal
              </DialogClose>
              <Button type="submit">Simpan Pelanggan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
