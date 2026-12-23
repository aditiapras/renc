import * as React from "react"

export type PlaceholderPageProps = {
  title: string
  description?: string
  children?: React.ReactNode
}

export function PlaceholderPage({
  title,
  description,
  children,
}: PlaceholderPageProps) {
  return (
    <div className="flex flex-1 flex-col gap-4 mt-16">
      <div>
        <h1 className="font-poppins text-2xl">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children ?? (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Halaman {title} siap diisi pada tahap berikutnya.
        </div>
      )}
    </div>
  )
}
