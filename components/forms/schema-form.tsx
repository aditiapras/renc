"use client"

import * as React from "react"
import { cn } from "cn"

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"

export type FormFieldDef = {
  name: string
  label: string
  type?: "text" | "email" | "number" | "date" | "textarea" | "select" | "file"
  placeholder?: string
  options?: Array<{ label: string; value: string }>
  defaultValue?: string
  required?: boolean
  span?: 1 | 2
}

export type SchemaFormProps = {
  trigger?: React.ReactNode
  title: string
  description?: string
  fields: FormFieldDef[]
  onSubmit?: (values: Record<string, string>) => void | false
  submitLabel?: string
  className?: string
  columns?: 1 | 2
  initialValues?: Record<string, string>
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function buildInitialValues(
  fields: FormFieldDef[],
  initialValues?: Record<string, string>
) {
  return {
    ...Object.fromEntries(
      fields.map((field) => [field.name, field.defaultValue ?? ""])
    ),
    ...(initialValues ?? {}),
  }
}

function FormFields({
  fields,
  values,
  setField,
  columns = 1,
}: {
  fields: FormFieldDef[]
  values: Record<string, string>
  setField: (name: string, value: string) => void
  columns?: 1 | 2
}) {
  const idPrefix = React.useId()

  return (
    <FieldGroup
      className={cn(columns === 2 && "grid grid-cols-1 gap-3 sm:grid-cols-2")}
    >
      {fields.map((field) => {
        const id = `${idPrefix}-${field.name}`
        const value = values[field.name] ?? ""

        return (
          <Field
            key={field.name}
            className={cn(field.span === 2 && "sm:col-span-2")}
          >
            <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
            {field.type === "textarea" ? (
              <Textarea
                id={id}
                value={value}
                onChange={(event) => setField(field.name, event.target.value)}
                placeholder={field.placeholder}
                required={field.required}
                rows={3}
              />
            ) : field.type === "select" ? (
              <Select
                value={value}
                onValueChange={(next) =>
                  setField(field.name, String(next ?? ""))
                }
              >
                <SelectTrigger id={id} className="w-full bg-background">
                  <SelectValue>
                    {(selected) =>
                      field.options?.find((option) => option.value === selected)
                        ?.label ??
                      field.placeholder ??
                      "Select"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="p-1">
                  {field.options?.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="text-muted-foreground data-[selected]:text-foreground data-[highlighted]:text-foreground"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : field.type === "file" ? (
              <Input
                id={id}
                type="file"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  setField(field.name, file?.name ?? "")
                  file?.text().then((text) => setField(`${field.name}__text`, text))
                }}
                required={field.required}
              />
            ) : (
              <Input
                id={id}
                type={field.type ?? "text"}
                value={value}
                onChange={(event) => setField(field.name, event.target.value)}
                placeholder={field.placeholder}
                required={field.required}
              />
            )}
          </Field>
        )
      })}
    </FieldGroup>
  )
}

function useSchemaFormState(
  fields: FormFieldDef[],
  onSubmit?: (values: Record<string, string>) => void | false,
  initialValues?: Record<string, string>,
  controlledOpen?: boolean,
  controlledOnOpenChange?: (open: boolean) => void
) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = (next: boolean) => {
    if (controlledOnOpenChange) controlledOnOpenChange(next)
    else setInternalOpen(next)
  }
  const [values, setValues] = React.useState<Record<string, string>>(() =>
    buildInitialValues(fields, initialValues)
  )

  const setField = (name: string, value: string) =>
    setValues((prev) => ({ ...prev, [name]: value }))

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) setValues(buildInitialValues(fields, initialValues))
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // onSubmit boleh menolak penutupan dengan `return false` (validasi gagal).
    if (onSubmit?.(values) === false) return
    setOpen(false)
    setValues(buildInitialValues(fields, initialValues))
  }

  return {
    open,
    setOpen,
    values,
    setField,
    handleOpenChange,
    handleSubmit,
  }
}

export function SchemaFormDialog({
  trigger,
  title,
  description,
  fields,
  onSubmit,
  submitLabel = "Save",
  className,
  columns = 1,
  initialValues,
  open,
  onOpenChange,
}: SchemaFormProps) {
  const form = useSchemaFormState(
    fields,
    onSubmit,
    initialValues,
    open,
    onOpenChange
  )

  return (
    <>
      {trigger && (
        <span className="contents" onClick={() => form.setOpen(true)}>
          {trigger}
        </span>
      )}
      <Dialog open={form.open} onOpenChange={form.handleOpenChange}>
        <DialogContent className={cn("sm:max-w-md", className)}>
          <form onSubmit={form.handleSubmit}>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              {description && (
                <DialogDescription>{description}</DialogDescription>
              )}
            </DialogHeader>
            <div className="mt-4">
              <FormFields
                fields={fields}
                values={form.values}
                setField={form.setField}
                columns={columns}
              />
            </div>
            <DialogFooter className="mt-4">
              <DialogClose render={<Button variant="outline" type="button" />}>
                Cancel
              </DialogClose>
              <Button type="submit">{submitLabel}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function SchemaFormSheet({
  trigger,
  title,
  description,
  fields,
  onSubmit,
  submitLabel = "Save",
  className,
  columns = 1,
  initialValues,
  open,
  onOpenChange,
}: SchemaFormProps) {
  const form = useSchemaFormState(
    fields,
    onSubmit,
    initialValues,
    open,
    onOpenChange
  )

  return (
    <>
      {trigger && (
        <span className="contents" onClick={() => form.setOpen(true)}>
          {trigger}
        </span>
      )}
      <Sheet open={form.open} onOpenChange={form.handleOpenChange}>
        <SheetContent
          className={cn(
            columns === 2 ? "sm:max-w-3xl" : "sm:max-w-lg",
            className
          )}
        >
          <form onSubmit={form.handleSubmit} className="flex h-full flex-col">
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              {description && (
                <SheetDescription>{description}</SheetDescription>
              )}
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-4 py-2">
              <FormFields
                fields={fields}
                values={form.values}
                setField={form.setField}
                columns={columns}
              />
            </div>
            <SheetFooter className="border-t">
              <SheetClose render={<Button variant="outline" type="button" />}>
                Cancel
              </SheetClose>
              <Button type="submit">{submitLabel}</Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
