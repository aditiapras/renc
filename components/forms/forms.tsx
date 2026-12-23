"use client"

import * as React from "react"
import {
  ArrowLeftRight,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Lock,
  Package,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Target,
  Truck,
  Upload,
  UserPlus,
  Wallet,
  Wrench,
  XCircle,
} from "lucide-react"

import {
  SchemaFormDialog,
  SchemaFormSheet,
  type FormFieldDef,
} from "@/components/forms/schema-form"
import { Button } from "@/components/ui/button"
import { assets } from "@/lib/dummy-data/assets"
import { events } from "@/lib/dummy-data/events"
import { accountingPeriods } from "@/lib/dummy-data/finance"
import { consumableItems } from "@/lib/dummy-data/inventory"
import {
  cashAccounts,
  costCategories,
  customers,
  ledgerAccounts,
  locations,
  vendors,
} from "@/lib/dummy-data/master"
import { formatLabel } from "@/lib/format"

const eventOptions = events.map((event) => ({
  label: `${event.code} — ${event.customerName}`,
  value: event.code,
}))

const customerOptions = customers.map((customer) => ({
  label: customer.name,
  value: customer.id,
}))

const vendorOptions = vendors.map((vendor) => ({
  label: vendor.name,
  value: vendor.id,
}))

const locationOptions = locations.map((location) => ({
  label: location.name,
  value: location.id,
}))

const cashAccountOptions = cashAccounts.map((account) => ({
  label: account.name,
  value: account.id,
}))

const categoryOptions = costCategories.map((category) => ({
  label: category.name,
  value: category.id,
}))

const ledgerAccountOptions = ledgerAccounts.map((account) => ({
  label: `${account.code} — ${account.name}`,
  value: account.id,
}))

const assetOptions = assets.map((asset) => ({
  label: `${asset.code} — ${asset.name}`,
  value: asset.id,
}))

const skuOptions = consumableItems.map((item) => ({
  label: `${item.sku} — ${item.name}`,
  value: item.id,
}))

const labelOptions = (values: string[]) =>
  values.map((value) => ({ label: formatLabel(value), value }))

function FormTrigger({
  icon: Icon,
  children,
  variant = "default",
  className,
}: {
  icon?: React.ElementType
  children: React.ReactNode
  variant?: React.ComponentProps<typeof Button>["variant"]
  className?: string
}) {
  return (
    <Button type="button" variant={variant} className={className}>
      {Icon && <Icon />}
      {children}
    </Button>
  )
}

type TriggerProps = { trigger?: React.ReactNode }

// ---------- Event ----------

const eventFields: FormFieldDef[] = [
  {
    name: "customerId",
    label: "Pelanggan",
    type: "select",
    options: customerOptions,
    defaultValue: customerOptions[0]?.value,
  },
  {
    name: "type",
    label: "Jenis Acara",
    type: "select",
    options: labelOptions(["Wedding", "Engagement"]),
    defaultValue: "Wedding",
  },
  { name: "eventDate", label: "Tanggal Acara", type: "date", required: true },
  { name: "setupDate", label: "Tanggal Pasang", type: "date" },
  { name: "teardownDate", label: "Tanggal Bongkar", type: "date" },
  { name: "venue", label: "Venue", type: "textarea", placeholder: "Nama venue", required: true, span: 2 },
  { name: "contractValue", label: "Nilai Kontrak (Rp)", type: "number" },
  { name: "budgetBaseline", label: "Anggaran Baseline (Rp)", type: "number" },
  {
    name: "notes",
    label: "Catatan",
    type: "textarea",
    placeholder: "Paket, kebutuhan khusus, dll.",
    span: 2,
  },
]

export function EventFormSheet({
  trigger,
  initialValues,
}: TriggerProps & { initialValues?: Record<string, string> }) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={CalendarPlus}>Buat Event Baru</FormTrigger>
        )
      }
      title={initialValues ? "Edit Event" : "Buat Event Baru"}
      description="Lengkapi data acara, jadwal pasang-bongkar, venue, dan estimasi nilai kontrak."
      fields={eventFields}
      initialValues={initialValues}
      columns={2}
      submitLabel="Simpan Event"
    />
  )
}

const contractFields: FormFieldDef[] = [
  { name: "version", label: "Versi Kontrak", type: "number", defaultValue: "2" },
  { name: "date", label: "Tanggal Kontrak", type: "date", required: true },
  { name: "originalValue", label: "Nilai Asli (Rp)", type: "number" },
  { name: "discount", label: "Diskon (Rp)", type: "number" },
  { name: "netValue", label: "Nilai Neto (Rp)", type: "number" },
  { name: "notes", label: "Catatan Revisi", type: "textarea", span: 2 },
  { name: "dpAmount", label: "Nominal DP (Rp)", type: "number" },
  { name: "dpDueDate", label: "Jatuh Tempo DP", type: "date" },
  { name: "finalAmount", label: "Nominal Pelunasan (Rp)", type: "number" },
  { name: "finalDueDate", label: "Jatuh Tempo Pelunasan", type: "date" },
]

export function ContractFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Pencil}>Revisi Kontrak</FormTrigger>}
      title="Revisi Kontrak & Termin"
      description="Simpan versi kontrak baru beserta jadwal termin pembayaran."
      fields={contractFields}
      columns={2}
      submitLabel="Simpan Kontrak"
    />
  )
}

export function BudgetLineFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={Plus}>Tambah Baris Anggaran</FormTrigger>
        )
      }
      title="Tambah Baris Anggaran"
      description="Isi kategori, deskripsi, dan nominal anggaran per kategori biaya."
      columns={2}
      fields={[
        {
          name: "categoryId",
          label: "Kategori Biaya",
          type: "select",
          options: categoryOptions,
          defaultValue: categoryOptions[0]?.value,
        },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
        { name: "baselineAmount", label: "Baseline (Rp)", type: "number" },
        { name: "revisedAmount", label: "Revisi (Rp)", type: "number" },
        { name: "actualAmount", label: "Realisasi (Rp)", type: "number" },
      ]}
      submitLabel="Simpan Anggaran"
    />
  )
}

export function RequirementFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? <FormTrigger icon={Plus}>Tambah Kebutuhan</FormTrigger>
      }
      title="Tambah Kebutuhan Barang & Sewa"
      description="Catat kebutuhan aset, consumables, rental, atau jasa untuk event."
      columns={2}
      fields={[
        {
          name: "type",
          label: "Tipe",
          type: "select",
          options: labelOptions(["asset", "consumable", "rental", "service"]),
          defaultValue: "asset",
        },
        { name: "name", label: "Nama Barang / Jasa", required: true },
        { name: "plannedQty", label: "Qty Rencana", type: "number" },
        { name: "actualQty", label: "Qty Aktual", type: "number" },
        { name: "unit", label: "Satuan", placeholder: "unit / ikat / paket" },
        { name: "unitCost", label: "Harga Satuan (Rp)", type: "number" },
      ]}
      submitLabel="Simpan Kebutuhan"
    />
  )
}

export function DirectCostFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={
        trigger ?? (
          <FormTrigger icon={Plus}>Catat Biaya Langsung</FormTrigger>
        )
      }
      title="Catat Biaya Langsung"
      description="Biaya langsung ditampung di PDP sebelum jasa selesai, lalu pindah ke HPP."
      columns={2}
      fields={[
        {
          name: "categoryId",
          label: "Kategori Biaya",
          type: "select",
          options: categoryOptions,
          defaultValue: categoryOptions[0]?.value,
        },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
        { name: "date", label: "Tanggal", type: "date", required: true },
        { name: "amount", label: "Jumlah (Rp)", type: "number", required: true },
        {
          name: "status",
          label: "Status Biaya",
          type: "select",
          options: labelOptions(["Draft", "PDP", "HPP"]),
          defaultValue: "PDP",
        },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Biaya"
    />
  )
}

export function PaymentFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Wallet}>Catat Pembayaran</FormTrigger>}
      title="Catat Pembayaran Pelanggan"
      description="Catat penerimaan DP atau pelunasan ke rekening kas/bank."
      fields={[
        {
          name: "type",
          label: "Jenis Pembayaran",
          type: "select",
          options: [
            { label: "Uang Muka (DP)", value: "dp" },
            { label: "Pelunasan", value: "pelunasan" },
          ],
          defaultValue: "dp",
        },
        { name: "date", label: "Tanggal", type: "date", required: true },
        { name: "amount", label: "Jumlah (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Rekening Tujuan",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "reference", label: "Referensi", placeholder: "No. bukti transfer" },
      ]}
      submitLabel="Simpan Pembayaran"
    />
  )
}

function StageConfirm({
  label,
  title,
  description,
  icon,
  variant = "default",
  className,
}: {
  label: string
  title: string
  description: string
  icon?: React.ElementType
  variant?: React.ComponentProps<typeof Button>["variant"]
  className?: string
}) {
  return (
    <SchemaFormDialog
      trigger={
        <FormTrigger icon={icon} variant={variant} className={className}>
          {label}
        </FormTrigger>
      }
      title={title}
      description={description}
      fields={[
        {
          name: "note",
          label: "Catatan",
          type: "textarea",
          placeholder: "Catatan tindakan (opsional)",
        },
      ]}
      submitLabel="Konfirmasi"
    />
  )
}

export function EventStageActions() {
  return (
    <>
      <StageConfirm
        icon={CheckCircle2}
        label="Konfirmasi Kontrak"
        title="Konfirmasi Kontrak"
        description="Nilai jual dan target biaya akan dikunci sebagai versi kontrak."
        variant="secondary"
      />
      <StageConfirm
        icon={CheckCircle2}
        label="Selesaikan Jasa"
        title="Selesaikan Jasa"
        description="Pendapatan diakui dan PDP dipindahkan ke HPP sesuai kebijakan."
        variant="secondary"
      />
      <StageConfirm
        icon={Lock}
        label="Tutup Review Biaya"
        title="Tutup Review Biaya"
        description="Angka costing event akan dikunci setelah review biaya selesai."
        variant="secondary"
      />
      <StageConfirm
        icon={XCircle}
        label="Batalkan Event (DP Hangus)"
        title="Batalkan Event — DP Hangus"
        description="Reservasi dilepas, DP diakui sebagai pendapatan pembatalan, dan biaya PDP hangus dibebankan terpisah."
        variant="secondary"
      />
    </>
  )
}

// ---------- Inventory ----------

export function ItemFormSheet({
  trigger,
  initialValues,
}: TriggerProps & { initialValues?: Record<string, string> }) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Tambah SKU</FormTrigger>}
      title={initialValues ? "Edit SKU Consumables" : "Tambah SKU Consumables"}
      description="Lengkapi master barang habis pakai dan saldo awal per lokasi."
      initialValues={initialValues}
      columns={2}
      fields={[
        { name: "sku", label: "SKU", placeholder: "BNG001", required: true },
        { name: "name", label: "Nama Barang", required: true },
        { name: "category", label: "Kategori", placeholder: "Bunga / Bahan Dasar" },
        { name: "baseUnit", label: "Satuan Dasar", placeholder: "ikat / buah" },
        { name: "packageConversion", label: "Konversi Kemasan", placeholder: "1 dus = 12 batang", span: 2 },
        { name: "minStock", label: "Stok Minimum", type: "number" },
        { name: "averageCost", label: "Harga Rata-rata (Rp)", type: "number" },
        {
          name: "locationId",
          label: "Lokasi Awal",
          type: "select",
          options: locationOptions,
          defaultValue: locationOptions[0]?.value,
        },
        { name: "openingStock", label: "Stok Awal", type: "number" },
      ]}
      submitLabel="Simpan SKU"
    />
  )
}

export function MovementFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={ArrowLeftRight}>Catat Mutasi</FormTrigger>}
      title="Catat Mutasi Stok"
      description="Pilih tipe mutasi: pembelian, pengeluaran event, transfer, retur, rusak, atau koreksi opname."
      columns={2}
      fields={[
        {
          name: "type",
          label: "Tipe Mutasi",
          type: "select",
          options: labelOptions([
            "purchase_in",
            "issue_event",
            "transfer",
            "return_event",
            "damaged",
            "opname_adjust",
          ]),
          defaultValue: "issue_event",
        },
        { name: "date", label: "Tanggal", type: "date", required: true },
        {
          name: "skuId",
          label: "SKU",
          type: "select",
          options: skuOptions,
          defaultValue: skuOptions[0]?.value,
        },
        {
          name: "locationId",
          label: "Lokasi",
          type: "select",
          options: locationOptions,
          defaultValue: locationOptions[0]?.value,
        },
        {
          name: "toLocationId",
          label: "Lokasi Tujuan (transfer)",
          type: "select",
          options: locationOptions,
        },
        { name: "qty", label: "Qty", type: "number", required: true },
        {
          name: "eventCode",
          label: "Event Terkait",
          type: "select",
          options: eventOptions,
        },
        { name: "reference", label: "Referensi", placeholder: "No. dokumen / sumber" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Mutasi"
    />
  )
}

export function OpnameFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={ClipboardCheck}>Mulai Stok Opname</FormTrigger>}
      title="Mulai Stok Opname"
      description="Masukkan hasil hitung fisik untuk dibandingkan dengan catatan sistem."
      columns={2}
      fields={[
        { name: "date", label: "Tanggal Opname", type: "date", required: true },
        {
          name: "locationId",
          label: "Lokasi",
          type: "select",
          options: locationOptions,
          defaultValue: locationOptions[0]?.value,
        },
        {
          name: "skuId",
          label: "SKU",
          type: "select",
          options: skuOptions,
          defaultValue: skuOptions[0]?.value,
        },
        { name: "physicalQty", label: "Qty Fisik", type: "number", required: true },
        { name: "reason", label: "Alasan Selisih", type: "textarea", placeholder: "Jika ada selisih", span: 2 },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Opname"
    />
  )
}

export function OpnameApprovalDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={
        trigger ?? (
          <FormTrigger variant="outline">Setujui Koreksi</FormTrigger>
        )
      }
      title="Persetujuan Koreksi Stok"
      description="Koreksi yang disetujui menghasilkan mutasi koreksi dan jejak audit."
      fields={[
        { name: "approver", label: "Nama Penyetuju", required: true },
        { name: "reason", label: "Alasan Persetujuan", type: "textarea" },
      ]}
      submitLabel="Setujui"
    />
  )
}

export function WarehouseMovementSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Package}>Input Barang Keluar</FormTrigger>}
      title="Input Barang Keluar / Kembali"
      description="Catat barang keluar atau kembali beserta kondisinya."
      columns={2}
      fields={[
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "item", label: "Nama / Kode Barang", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        {
          name: "condition",
          label: "Kondisi",
          type: "select",
          options: labelOptions(["good", "damaged", "lost"]),
          defaultValue: "good",
        },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan"
    />
  )
}

// ---------- Purchasing ----------

export function PurchaseOrderFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Buat Pesanan</FormTrigger>}
      title="Buat Pesanan Pembelian"
      description="Catat pesanan untuk stok consumables, aset, jasa, atau pembelian langsung event."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendor",
          type: "select",
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        {
          name: "type",
          label: "Tipe",
          type: "select",
          options: labelOptions(["consumable", "asset", "service", "direct_event"]),
          defaultValue: "consumable",
        },
        { name: "eventCode", label: "Event Terkait", type: "select", options: eventOptions },
        { name: "date", label: "Tanggal", type: "date", required: true },
        { name: "description", label: "Deskripsi Barang / Jasa", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "unit", label: "Satuan", placeholder: "unit / ikat" },
        { name: "unitPrice", label: "Harga Satuan (Rp)", type: "number" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Pesanan"
    />
  )
}

export function ReceiptFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Receipt}>Catat Penerimaan</FormTrigger>}
      title="Catat Penerimaan Barang / Jasa"
      description="Penerimaan sebelum faktur masuk dicatat sebagai beban akrual."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendor",
          type: "select",
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        { name: "purchaseOrder", label: "No. Pesanan", placeholder: "PO202607001" },
        { name: "date", label: "Tanggal Terima", type: "date", required: true },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty Diterima", type: "number", required: true },
        { name: "unit", label: "Satuan" },
        { name: "unitPrice", label: "Harga Satuan (Rp)", type: "number" },
        { name: "invoiceNumber", label: "No. Faktur", placeholder: "Kosongkan jika akrual" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: labelOptions(["received", "accrued", "billed"]),
          defaultValue: "accrued",
        },
      ]}
      submitLabel="Simpan Penerimaan"
    />
  )
}

export function RentalFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Truck}>Buat Rental</FormTrigger>}
      title="Buat Order Rental"
      description="Catat rental barang dari vendor beserta periode dan deposit."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendor Rental",
          type: "select",
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "startDate", label: "Tanggal Ambil", type: "date", required: true },
        { name: "endDate", label: "Tanggal Kembali", type: "date", required: true },
        { name: "item", label: "Item Rental", type: "textarea", required: true, span: 2 },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "unitPrice", label: "Harga Satuan (Rp)", type: "number" },
        { name: "deposit", label: "Deposit (Rp)", type: "number" },
      ]}
      submitLabel="Simpan Rental"
    />
  )
}

export function RentalReturnSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Truck}>Catat Retur</FormTrigger>}
      title="Catat Retur & Penyelesaian Deposit"
      description="Catat kondisi barang kembali dan penyelesaian deposit vendor."
      columns={2}
      fields={[
        { name: "returnDate", label: "Tanggal Kembali", type: "date", required: true },
        {
          name: "condition",
          label: "Kondisi Barang",
          type: "select",
          options: labelOptions(["good", "damaged"]),
          defaultValue: "good",
        },
        {
          name: "depositStatus",
          label: "Status Deposit",
          type: "select",
          options: labelOptions(["returned", "deducted", "applied"]),
          defaultValue: "returned",
        },
        { name: "deduction", label: "Potongan Deposit (Rp)", type: "number" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Retur"
    />
  )
}

export function VendorFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>Tambah Vendor</FormTrigger>}
      title="Tambah Vendor"
      description="Lengkapi master vendor (florist, rental, supplier, transport, kru)."
      fields={[
        { name: "name", label: "Nama Vendor", required: true },
        {
          name: "category",
          label: "Kategori",
          type: "select",
          options: labelOptions(["florist", "rental", "supplier", "transport", "crew"]),
          defaultValue: "supplier",
        },
        { name: "contactName", label: "Nama Kontak" },
        { name: "phone", label: "Telepon" },
        { name: "address", label: "Alamat", type: "textarea" },
      ]}
      submitLabel="Simpan Vendor"
    />
  )
}

// ---------- Finance ----------

export function TransactionFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Catat Transaksi</FormTrigger>}
      title="Catat Transaksi Kas / Bank"
      description="Penerimaan, pengeluaran, transfer, setoran modal, atau dividen tanpa input debit/kredit."
      columns={2}
      fields={[
        {
          name: "type",
          label: "Tipe Transaksi",
          type: "select",
          options: [
            { label: "Penerimaan", value: "receipt" },
            { label: "Pengeluaran", value: "payment" },
            { label: "Transfer Antar Rekening", value: "transfer" },
            { label: "Setoran Modal", value: "capital" },
            { label: "Dividen Tahunan", value: "dividend" },
          ],
          defaultValue: "receipt",
        },
        { name: "date", label: "Tanggal", type: "date", required: true },
        {
          name: "accountId",
          label: "Rekening Sumber / Tujuan",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        {
          name: "toAccountId",
          label: "Rekening Tujuan (transfer)",
          type: "select",
          options: cashAccountOptions,
        },
        { name: "amount", label: "Jumlah (Rp)", type: "number", required: true },
        { name: "transferFee", label: "Biaya Transfer (Rp)", type: "number" },
        { name: "counterparty", label: "Pihak Terkait", placeholder: "Nama pelanggan / vendor" },
        { name: "eventCode", label: "Event Terkait", type: "select", options: eventOptions },
        { name: "reference", label: "Referensi", placeholder: "No. bukti / transfer" },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
      ]}
      submitLabel="Simpan Transaksi"
    />
  )
}

export function PaymentAllocationSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wallet}>Alokasi Pembayaran</FormTrigger>}
      title="Alokasi Pembayaran Pelanggan"
      description="Terapkan pembayaran ke tagihan atau uang muka pelanggan."
      columns={2}
      fields={[
        {
          name: "target",
          label: "Tagihan / DP",
          type: "select",
          options: [
            { label: "INVWD00101 — WD001", value: "INVWD00101" },
            { label: "DPWD002 — WD002", value: "DPWD002" },
          ],
          defaultValue: "INVWD00101",
        },
        { name: "date", label: "Tanggal", type: "date", required: true },
        { name: "amount", label: "Jumlah (Rp)", type: "number", required: true },
        {
          name: "accountId",
          label: "Rekening",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "reference", label: "Referensi" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Alokasi"
    />
  )
}

export function VendorBillFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Catat Tagihan Vendor</FormTrigger>}
      title="Catat Tagihan Vendor"
      description="Catat faktur vendor beserta jatuh tempo dan event terkait."
      columns={2}
      fields={[
        {
          name: "vendorId",
          label: "Vendor",
          type: "select",
          options: vendorOptions,
          defaultValue: vendorOptions[0]?.value,
        },
        { name: "eventCode", label: "Event Terkait", type: "select", options: eventOptions },
        { name: "date", label: "Tanggal Faktur", type: "date", required: true },
        { name: "dueDate", label: "Jatuh Tempo", type: "date", required: true },
        { name: "invoiceNumber", label: "No. Faktur", required: true },
        { name: "amount", label: "Nominal (Rp)", type: "number", required: true },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Tagihan"
    />
  )
}

export function BankImportDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Upload}>Impor Mutasi CSV</FormTrigger>}
      title="Impor Mutasi Bank (CSV)"
      description="Unggah file mutasi rekening untuk pencocokan transaksi sistem."
      fields={[
        {
          name: "accountId",
          label: "Rekening Bank",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "period", label: "Periode", placeholder: "2026-07" },
        { name: "file", label: "File CSV", type: "file", required: true },
        { name: "notes", label: "Catatan", type: "textarea" },
      ]}
      submitLabel="Impor"
    />
  )
}

export function BankFeeDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger variant="outline" icon={Receipt}>Catat Biaya Bank</FormTrigger>}
      title="Catat Biaya Bank / Selisih"
      description="Catat biaya administrasi bank atau selisih rekonsiliasi."
      fields={[
        { name: "date", label: "Tanggal", type: "date", required: true },
        {
          name: "accountId",
          label: "Rekening",
          type: "select",
          options: cashAccountOptions,
          defaultValue: cashAccountOptions[0]?.value,
        },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
        { name: "amount", label: "Jumlah (Rp)", type: "number", required: true },
      ]}
      submitLabel="Simpan"
    />
  )
}

export function ManualJournalSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Buat Jurnal Manual</FormTrigger>}
      title="Buat Jurnal Manual"
      description="Jurnal berpasangan manual untuk Finance/Pemilik berwenang dengan bukti dan review."
      columns={2}
      fields={[
        { name: "date", label: "Tanggal", type: "date", required: true },
        { name: "period", label: "Periode", placeholder: "2026-07", required: true },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
        {
          name: "debitAccountId",
          label: "Akun Debit",
          type: "select",
          options: ledgerAccountOptions,
          defaultValue: ledgerAccountOptions[0]?.value,
        },
        {
          name: "creditAccountId",
          label: "Akun Kredit",
          type: "select",
          options: ledgerAccountOptions,
          defaultValue: ledgerAccountOptions[0]?.value,
        },
        { name: "amount", label: "Jumlah (Rp)", type: "number", required: true },
        { name: "eventCode", label: "Event Terkait", type: "select", options: eventOptions },
      ]}
      submitLabel="Posting Jurnal"
    />
  )
}

export function ReversalDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger variant="outline" icon={RotateCcw}>Reversal Jurnal</FormTrigger>}
      title="Reversal Jurnal"
      description="Reversal membuat entri lawan; entri asli tetap terlihat dalam jejak audit."
      fields={[
        { name: "date", label: "Tanggal Reversal", type: "date", required: true },
        { name: "reason", label: "Alasan Reversal", type: "textarea", required: true },
      ]}
      submitLabel="Konfirmasi Reversal"
    />
  )
}

export function ClosePeriodDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Lock}>Tutup Periode</FormTrigger>}
      title="Tutup Periode Akuntansi"
      description="Pastikan seluruh checklist pra-tutup sudah selesai. Periode terkunci menolak posting mundur."
      fields={[
        {
          name: "period",
          label: "Periode",
          type: "select",
          options: accountingPeriods.map((period) => ({
            label: period.period,
            value: period.period,
          })),
          defaultValue: accountingPeriods[0]?.period,
        },
        { name: "reason", label: "Catatan / Alasan", type: "textarea" },
      ]}
      submitLabel="Kunci Periode"
    />
  )
}

// ---------- Assets ----------

const assetFields: FormFieldDef[] = [
  { name: "code", label: "Kode Aset", required: true },
  { name: "name", label: "Nama Aset", required: true },
  {
    name: "class",
    label: "Kelas",
    type: "select",
    options: labelOptions(["fixed_asset", "operational"]),
    defaultValue: "fixed_asset",
  },
  {
    name: "tracking",
    label: "Pelacakan",
    type: "select",
    options: labelOptions(["unit", "lot"]),
    defaultValue: "unit",
  },
  { name: "category", label: "Kategori" },
  { name: "acquisitionDate", label: "Tanggal Beli", type: "date" },
  { name: "acquisitionCost", label: "Biaya Perolehan (Rp)", type: "number" },
  { name: "residualValue", label: "Nilai Sisa (Rp)", type: "number" },
  { name: "usefulLifeMonths", label: "Masa Manfaat (bulan)", type: "number" },
  {
    name: "locationId",
    label: "Lokasi",
    type: "select",
    options: locationOptions,
    defaultValue: locationOptions[0]?.value,
  },
  {
    name: "condition",
    label: "Kondisi",
    type: "select",
    options: labelOptions(["available", "in_use", "maintenance", "damaged", "lost"]),
    defaultValue: "available",
  },
  { name: "quantity", label: "Qty", type: "number" },
  { name: "unit", label: "Satuan", placeholder: "unit" },
  { name: "lot", label: "Lot / Serial", span: 2 },
]

export function AssetFormSheet({
  trigger,
  initialValues,
}: TriggerProps & { initialValues?: Record<string, string> }) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Tambah Aset</FormTrigger>}
      title={initialValues ? "Edit Aset" : "Tambah Aset"}
      description="Lengkapi master aset hybrid (unit serial atau kelompok/lot)."
      fields={assetFields}
      initialValues={initialValues}
      columns={2}
      submitLabel="Simpan Aset"
    />
  )
}

export function ReservationFormSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={CalendarPlus}>Buat Reservasi</FormTrigger>}
      title="Buat Reservasi Aset"
      description="Reservasi memeriksa rentang pasang-bongkar dan potensi bentrok jadwal."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Aset",
          type: "select",
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "startDate", label: "Tanggal Mulai", type: "date", required: true },
        { name: "endDate", label: "Tanggal Selesai", type: "date", required: true },
        { name: "qty", label: "Qty", type: "number", required: true },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Reservasi"
    />
  )
}

export function AssetMovementSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Catat Pemakaian</FormTrigger>}
      title="Keluar → Kembali → Inspeksi Aset"
      description="Catat aset keluar untuk event, tanggal kembali, dan kondisi hasil inspeksi."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Aset",
          type: "select",
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        {
          name: "eventCode",
          label: "Event",
          type: "select",
          options: eventOptions,
          defaultValue: eventOptions[0]?.value,
        },
        { name: "outDate", label: "Tanggal Keluar", type: "date", required: true },
        { name: "returnDate", label: "Tanggal Kembali", type: "date" },
        { name: "qty", label: "Qty", type: "number", required: true },
        {
          name: "conditionOnReturn",
          label: "Kondisi Kembali",
          type: "select",
          options: labelOptions(["good", "damaged", "lost"]),
          defaultValue: "good",
        },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan"
    />
  )
}

export function MaintenanceFormSheet({
  trigger,
  defaultLabel = "Jadwalkan Perawatan",
}: TriggerProps & { defaultLabel?: string }) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Wrench}>{defaultLabel}</FormTrigger>}
      title="Jadwalkan Perawatan Aset"
      description="Catat pekerjaan perawatan rutin atau perbaikan beserta biayanya."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Aset",
          type: "select",
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        { name: "date", label: "Tanggal", type: "date", required: true },
        {
          name: "type",
          label: "Jenis",
          type: "select",
          options: labelOptions(["routine", "repair"]),
          defaultValue: "routine",
        },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, span: 2 },
        { name: "cost", label: "Biaya (Rp)", type: "number" },
        { name: "eventCode", label: "Event Terkait", type: "select", options: eventOptions },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: labelOptions(["planned", "done"]),
          defaultValue: "planned",
        },
      ]}
      submitLabel="Simpan Perawatan"
    />
  )
}

export function DepreciationDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Coins}>Jalankan Penyusutan</FormTrigger>}
      title="Jalankan Posting Penyusutan"
      description="Penyusutan garis lurus bulanan dicatat sebagai beban periode bisnis."
      fields={[
        { name: "period", label: "Periode", defaultValue: "2026-07", required: true },
        { name: "notes", label: "Catatan", type: "textarea" },
      ]}
      submitLabel="Jalankan"
    />
  )
}

export function RecoveryTargetSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Target}>Atur Target Recovery</FormTrigger>}
      title="Atur Target Cost Recovery"
      description="Cost recovery hanya indikator manajemen/pricing, tidak masuk HPP atau jurnal."
      columns={2}
      fields={[
        {
          name: "assetId",
          label: "Aset",
          type: "select",
          options: assetOptions,
          defaultValue: assetOptions[0]?.value,
        },
        { name: "targetAmount", label: "Target Nominal (Rp)", type: "number", required: true },
        { name: "targetUses", label: "Target Jumlah Penggunaan", type: "number", required: true },
        { name: "tariffPerUse", label: "Tarif Internal / Pakai (Rp)", type: "number" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Target"
    />
  )
}

// ---------- Settings ----------

export function BusinessSettingsSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Save}>Simpan Kebijakan</FormTrigger>}
      title="Profil Bisnis & Kebijakan Aktif"
      description="Parameter operasional yang memengaruhi perhitungan laporan."
      columns={2}
      fields={[
        { name: "timezone", label: "Zona Waktu", defaultValue: "Asia/Jakarta" },
        {
          name: "capitalizationThreshold",
          label: "Batas Kapitalisasi (Rp)",
          type: "number",
          defaultValue: "1000000",
        },
        {
          name: "dpPolicy",
          label: "Kebijakan Pembatalan",
          type: "select",
          options: [{ label: "DP Hangus, Tanpa Refund", value: "forfeited" }],
          defaultValue: "forfeited",
        },
        {
          name: "depreciationTreatment",
          label: "Perlakuan Penyusutan",
          type: "select",
          options: [{ label: "Beban Periode Bisnis", value: "period_expense" }],
          defaultValue: "period_expense",
        },
        {
          name: "revenueRecognition",
          label: "Pengakuan Pendapatan",
          type: "select",
          options: [{ label: "Saat Jasa Selesai", value: "on_service_completion" }],
          defaultValue: "on_service_completion",
        },
        {
          name: "inventoryValuation",
          label: "Penilaian Persediaan",
          type: "select",
          options: [{ label: "Rata-rata Bergerak", value: "moving_average" }],
          defaultValue: "moving_average",
        },
      ]}
      submitLabel="Simpan Kebijakan"
    />
  )
}

export function UserFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={UserPlus}>Tambah Pengguna</FormTrigger>}
      title="Tambah Pengguna"
      description="Buat akun pengguna dan tetapkan peran aksesnya."
      fields={[
        { name: "name", label: "Nama", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        {
          name: "role",
          label: "Peran",
          type: "select",
          options: [
            { label: "Pemilik", value: "owner" },
            { label: "Admin Event", value: "event_admin" },
            { label: "Gudang / Lapangan", value: "warehouse" },
            { label: "Finance", value: "finance" },
            { label: "Pembaca / Auditor", value: "auditor" },
          ],
          defaultValue: "event_admin",
        },
        {
          name: "active",
          label: "Status",
          type: "select",
          options: [
            { label: "Aktif", value: "true" },
            { label: "Nonaktif", value: "false" },
          ],
          defaultValue: "true",
        },
      ]}
      submitLabel="Simpan Pengguna"
    />
  )
}

export function AccountFormDialog({ trigger }: TriggerProps) {
  return (
    <SchemaFormDialog
      trigger={trigger ?? <FormTrigger icon={Plus}>Tambah Akun</FormTrigger>}
      title="Tambah Rekening / Akun"
      description="Tambahkan rekening kas/bank atau akun buku besar."
      fields={[
        { name: "code", label: "Kode Akun", required: true },
        { name: "name", label: "Nama Akun", required: true },
        {
          name: "type",
          label: "Tipe",
          type: "select",
          options: labelOptions(["bank", "cash"]),
          defaultValue: "bank",
        },
        { name: "openingBalance", label: "Saldo Awal (Rp)", type: "number" },
      ]}
      submitLabel="Simpan Akun"
    />
  )
}

export function MasterDataSheet({ trigger }: TriggerProps) {
  return (
    <SchemaFormSheet
      trigger={trigger ?? <FormTrigger icon={Plus}>Tambah Master Data</FormTrigger>}
      title="Tambah Master Data"
      description="Tambahkan lokasi gudang, satuan & konversi, atau kategori biaya/barang."
      columns={2}
      fields={[
        {
          name: "jenis",
          label: "Jenis Master",
          type: "select",
          options: [
            { label: "Lokasi", value: "location" },
            { label: "Satuan & Konversi", value: "unit" },
            { label: "Kategori Biaya / Barang", value: "category" },
          ],
          defaultValue: "location",
        },
        { name: "code", label: "Kode", required: true },
        { name: "name", label: "Nama", required: true },
        { name: "group", label: "Tipe / Grup", placeholder: "warehouse / event / consumable" },
        { name: "conversion", label: "Faktor Konversi", type: "number" },
        { name: "notes", label: "Catatan", type: "textarea", span: 2 },
      ]}
      submitLabel="Simpan Master"
    />
  )
}
