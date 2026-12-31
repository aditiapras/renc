import * as React from "react"
import { useTranslations } from "next-intl"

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
  const t = useTranslations("common")
  return (
    <div className="flex flex-1 flex-col gap-4 mt-8">
      <div>
        <h1 className="font-poppins text-2xl">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children ?? (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t("placeholderPage", { title })}
        </div>
      )}
    </div>
  )
}
