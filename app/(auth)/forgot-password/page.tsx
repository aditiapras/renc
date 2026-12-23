import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export default function ForgotPasswordPage() {
  return (
    <form className="flex flex-col gap-6">
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="font-poppins text-2xl font-medium">
            Lupa Password
          </h1>
          <p className="text-sm text-balance text-muted-foreground">
            Masukkan email akun Anda untuk menerima tautan reset password.
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" placeholder="m@example.com" required />
        </Field>
        <Field>
          <Button type="submit">Kirim tautan reset</Button>
          <FieldDescription className="text-center">
            Ingat password Anda?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Kembali ke login
            </Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
