import { Suspense } from "react"

import { DataTableDemo } from "@/components/demo/data-table-demo"

export default function DataTableDemoPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="font-poppins text-2xl font-medium">Data Table Demo</h1>
        <p className="text-sm text-muted-foreground">
          Example usage of the reusable DataTable (sort, search, row selection).
        </p>
      </div>
      <Suspense fallback={null}>
        <DataTableDemo />
      </Suspense>
    </main>
  )
}
