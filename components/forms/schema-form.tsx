"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { errorMessage } from "@/lib/convex-client"

export type FormFieldDef = {
  name: string
  label: string
  type?: "text" | "email" | "number" | "date" | "textarea" | "select" | "file"
  placeholder?: string | ((values: Record<string, string>) => string)
  /** Petunjuk singkat di bawah field; boleh dihitung dari nilai form. */
  hint?: string | ((values: Record<string, string>) => string | undefined)
  // BETA-055: opsi boleh bergantung pada nilai field lain (mis. jenis master data).
  options?:
    | Array<{ label: string; value: string; disabled?: boolean }>
    | ((values: Record<string, string>) => Array<{ label: string; value: string; disabled?: boolean }>)
  /** Field hanya tampil bila predikat nilai form terpenuhi. */
  when?: (values: Record<string, string>) => boolean
  defaultValue?: string
  required?: boolean
  readOnly?: boolean
  span?: 1 | 2
}

export type SchemaFormProps = {
  trigger?: React.ReactNode
  title: string
  description?: string
  fields: FormFieldDef[]
  // Boleh async (mutasi Convex); `false` atau Promise<false> menolak menutup form.
  onSubmit?: (values: Record<string, string>) => void | boolean | Promise<void | boolean>
  /** Validasi ramah sebelum submit; kembalikan pesan untuk menahan form. */
  validate?: (values: Record<string, string>) => string | undefined
  /**
   * Hitung field turunan dari nilai form (mis. Final Payment = Net Value - DP).
   * Dijalankan setelah setiap perubahan field dan saat form dibuka; menerima
   * nilai baru dan nilai sebelumnya agar bisa tahu field mana yang berubah.
   */
  derive?: (
    values: Record<string, string>,
    previous?: Record<string, string>
  ) => Record<string, string>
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
  const visibleFields = fields.filter(
    (field) => !field.when || field.when(values)
  )

  return (
    <FieldGroup
      className={cn(columns === 2 && "grid grid-cols-1 gap-3 sm:grid-cols-2")}
    >
      {visibleFields.map((field) => {
        const id = `${idPrefix}-${field.name}`
        const value = values[field.name] ?? ""
        const options =
          typeof field.options === "function"
            ? field.options(values)
            : field.options
        const placeholder =
          typeof field.placeholder === "function"
            ? field.placeholder(values)
            : field.placeholder
        const hint =
          typeof field.hint === "function" ? field.hint(values) : field.hint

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
                placeholder={placeholder}
                required={field.required}
                readOnly={field.readOnly}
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
                      options?.find((option) => option.value === selected)
                        ?.label ??
                      placeholder ??
                      "Select"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="p-1">
                  {options?.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled}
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
                placeholder={placeholder}
                required={field.required}
                readOnly={field.readOnly}
              />
            )}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          </Field>
        )
      })}
    </FieldGroup>
  )
}

function useSchemaFormState(
  fields: FormFieldDef[],
  onSubmit: ((values: Record<string, string>) => void | boolean | Promise<void | boolean>) | undefined,
  initialValues?: Record<string, string>,
  controlledOpen?: boolean,
  controlledOnOpenChange?: (open: boolean) => void,
  validate?: (values: Record<string, string>) => string | undefined,
  derive?: (
    values: Record<string, string>,
    previous?: Record<string, string>
  ) => Record<string, string>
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
  const [submitting, setSubmitting] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)

  const resetValues = () => {
    const base = buildInitialValues(fields, initialValues)
    setValues(derive ? { ...base, ...derive(base) } : base)
  }

  const setField = (name: string, value: string) => {
    setFormError(null)
    setValues((prev) => {
      const next = { ...prev, [name]: value }
      return derive ? { ...next, ...derive(next, prev) } : next
    })
  }

  // QA-072: saat form dibuka, isi ulang dengan nilai terbaru (prefill dari data
  // yang ada) lalu hitung field turunan. Controlled `open` ikut tertangani.
  const prevOpen = React.useRef(open)
  React.useEffect(() => {
    if (open && !prevOpen.current) {
      const base = buildInitialValues(fields, initialValues)
      setValues(derive ? { ...base, ...derive(base) } : base)
      setFormError(null)
    }
    prevOpen.current = open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) {
      resetValues()
      setFormError(null)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    // Validasi klien dulu supaya pesan ramah tampil di dalam form (bukan alert).
    const validationError = validate?.(values)
    if (validationError) {
      setFormError(validationError)
      return
    }
    setFormError(null)
    // onSubmit boleh menolak penutupan dengan `return false` (validasi gagal)
    // atau melempar error (penolakan server Convex) — form tetap terbuka.
    try {
      setSubmitting(true)
      const result = await onSubmit?.(values)
      if (result === false) return
      setOpen(false)
      resetValues()
    } catch (error) {
      setFormError(errorMessage(error) || "Gagal menyimpan. Coba lagi.")
    } finally {
      setSubmitting(false)
    }
  }

  return {
    open,
    setOpen,
    values,
    setField,
    handleOpenChange,
    handleSubmit,
    submitting,
    formError,
  }
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <Alert variant="destructive" className="mt-3">
      <AlertTitle>Gagal menyimpan</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export function SchemaFormDialog({
  trigger,
  title,
  description,
  fields,
  onSubmit,
  validate,
  derive,
  submitLabel = "Save",
  className,
  columns = 1,
  initialValues,
  open,
  onOpenChange,
}: SchemaFormProps) {
  const t = useTranslations("common.form")
  const form = useSchemaFormState(
    fields,
    onSubmit,
    initialValues,
    open,
    onOpenChange,
    validate,
    derive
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
              <FormError message={form.formError} />
            </div>
            <DialogFooter className="mt-4">
              <DialogClose render={<Button variant="outline" type="button" />}>
                {t("cancel")}
              </DialogClose>
              <Button type="submit" disabled={form.submitting}>
                {form.submitting ? t("saving") : submitLabel}
              </Button>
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
  validate,
  derive,
  submitLabel = "Save",
  className,
  columns = 1,
  initialValues,
  open,
  onOpenChange,
}: SchemaFormProps) {
  const t = useTranslations("common.form")
  const form = useSchemaFormState(
    fields,
    onSubmit,
    initialValues,
    open,
    onOpenChange,
    validate,
    derive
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
              <FormError message={form.formError} />
            </div>
            <SheetFooter className="border-t">
              <SheetClose render={<Button variant="outline" type="button" />}>
                {t("cancel")}
              </SheetClose>
              <Button type="submit" disabled={form.submitting}>
                {form.submitting ? t("saving") : submitLabel}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
