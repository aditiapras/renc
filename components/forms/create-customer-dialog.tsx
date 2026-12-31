"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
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

function normalizeCustomerKey(value: string) {
  return value.trim().toLowerCase().replace(/[\s-]+/g, "")
}

export function CreateCustomerDialogButton({ trigger }: { trigger?: React.ReactNode }) {
  const { customers, addCustomer } = useCustomers()
  const t = useTranslations("events.customers")
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [address, setAddress] = React.useState("")
  const [duplicateOf, setDuplicateOf] = React.useState<string | null>(null)

  const resetForm = () => {
    setName("")
    setPhone("")
    setEmail("")
    setAddress("")
    setDuplicateOf(null)
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    if (!trimmedName) return

    // Nama + telepon sama dianggap customer yang sama (BETA-008).
    const keyName = normalizeCustomerKey(trimmedName)
    const keyPhone = normalizeCustomerKey(trimmedPhone)
    const duplicate = keyPhone
      ? customers.find(
          (customer) =>
            normalizeCustomerKey(customer.name) === keyName &&
            normalizeCustomerKey(customer.phone ?? "") === keyPhone
        )
      : undefined
    if (duplicate) {
      setDuplicateOf(duplicate.name)
      return
    }
    setDuplicateOf(null)

    addCustomer({
      id: `cust${Date.now()}`,
      name: trimmedName,
      phone: trimmedPhone,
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
          {t("add")}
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
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </DialogHeader>

            <FieldGroup className="mt-4">
              {duplicateOf && (
                <p
                  role="alert"
                  className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  {t("duplicate", { name: duplicateOf })}
                </p>
              )}
              <Field>
                <FieldLabel htmlFor="customer-name">{t("name")}</FieldLabel>
                <Input
                  id="customer-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (duplicateOf) setDuplicateOf(null)
                  }}
                  placeholder={t("namePlaceholder")}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-phone">{t("phone")}</FieldLabel>
                <Input
                  id="customer-phone"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value)
                    if (duplicateOf) setDuplicateOf(null)
                  }}
                  placeholder="0812-0000-0000"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-email">{t("email")}</FieldLabel>
                <Input
                  id="customer-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-address">{t("address")}</FieldLabel>
                <Textarea
                  id="customer-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder={t("addressPlaceholder")}
                  rows={3}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="mt-4">
              <DialogClose render={<Button variant="outline" type="button" />}>
                {t("cancel")}
              </DialogClose>
              <Button type="submit">{t("save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
