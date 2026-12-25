import * as React from "react"
import Link from "next/link"
import { GalleryVerticalEndIcon } from "lucide-react"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <Link
            href="/"
            className="flex items-center gap-1 font-poppins font-medium"
          >
            <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GalleryVerticalEndIcon className="size-4" />
            </div>
            <p>
              Rencana{" "}
              <span className="font-light text-muted-foreground">Dekorasi</span>
            </p>
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">{children}</div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-muted lg:block">
        <img
          src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1740&q=80"
          alt="Wedding floral decoration"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-10 text-white">
          <div className="flex items-center gap-2 font-poppins text-xl font-medium">
            <div className="flex size-8 items-center justify-center rounded-md bg-white/15 backdrop-blur">
              <GalleryVerticalEndIcon className="size-5" />
            </div>
            Rencana <span className="font-light text-white/70">Dekorasi</span>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-white/80">
            Manage wedding events, asset and material inventory, and your
            decoration business finances in one place.
          </p>
        </div>
      </div>
    </div>
  )
}
