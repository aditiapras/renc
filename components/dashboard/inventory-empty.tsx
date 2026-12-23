import { PackageOpen } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus } from "@keyline-icons/react"

export function InventoryEmpty() {
  return (
    <div className="relative mt-2 flex min-h-[420px] items-center justify-center overflow-hidden">
      <div className="absolute inset-x-0 top-0 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-64 rounded-xl border border-dashed border-border/70"
          />
        ))}
      </div>

      <div className="relative z-10 flex max-w-md flex-col items-center gap-3 px-6 py-6 text-center">
        <div className="flex size-11 items-center justify-center rounded-xl border bg-background shadow-sm">
          <PackageOpen className="size-5 text-muted-foreground" />
        </div>
        <h3 className="font-poppins text-base font-semibold">
          Belum ada barang inventory
        </h3>
        <p className="text-sm text-balance text-muted-foreground">
          Tambahkan barang pertama Anda untuk mulai mencatat stok bahan dan
          aset dekorasi.
        </p>
        <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-2">
          <Button variant="outline"><Plus /> Tambah barang</Button>
        </div>
      </div>
    </div>
  )
}
