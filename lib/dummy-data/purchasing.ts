import type {
  PurchaseOrder,
  Receipt,
  RentalOrder,
} from "./types"

export const purchaseOrders: PurchaseOrder[] = [
  {
    id: "po001",
    number: "PO202607001",
    date: "2026-07-06",
    vendorId: "vend001",
    type: "consumable",
    eventId: "WD001",
    status: "paid",
    lines: [
      {
        id: "pol001",
        description: "Bunga Segar",
        skuId: "skubng001",
        qty: 300,
        unit: "ikat",
        unitPrice: 40_000,
        total: 12_000_000,
      },
    ],
    total: 12_000_000,
  },
  {
    id: "po002",
    number: "PO202607002",
    date: "2026-07-05",
    vendorId: "vend002",
    type: "asset",
    eventId: "WD001",
    status: "paid",
    lines: [
      {
        id: "pol002",
        description: "Rangka Reusable Baru",
        qty: 1,
        unit: "unit",
        unitPrice: 8_000_000,
        total: 8_000_000,
      },
    ],
    total: 8_000_000,
  },
  {
    id: "po003",
    number: "PO202607003",
    date: "2026-07-12",
    vendorId: "vend003",
    type: "direct_event",
    eventId: "WD001",
    status: "paid",
    lines: [
      {
        id: "pol003",
        description: "Sewa Kursi Tambahan & Tenda",
        qty: 1,
        unit: "paket",
        unitPrice: 6_000_000,
        total: 6_000_000,
      },
    ],
    total: 6_000_000,
  },
  {
    id: "po004",
    number: "PO202608001",
    date: "2026-08-03",
    vendorId: "vend007",
    type: "consumable",
    eventId: "WD003",
    status: "partial",
    lines: [
      {
        id: "pol004",
        description: "Kain Tile Sekali Pakai",
        skuId: "skuktn001",
        qty: 100,
        unit: "meter",
        unitPrice: 10_000,
        total: 1_000_000,
      },
    ],
    total: 1_000_000,
  },
]

export const receipts: Receipt[] = [
  {
    id: "rc001",
    number: "RC202607001",
    date: "2026-07-06",
    purchaseOrderId: "po001",
    vendorId: "vend001",
    eventId: "WD001",
    lines: [
      {
        id: "rcl001",
        description: "Bunga Segar",
        skuId: "skubng001",
        qty: 300,
        unit: "ikat",
        unitPrice: 40_000,
        total: 12_000_000,
      },
    ],
    total: 12_000_000,
    status: "billed",
    invoiceNumber: "INVTBL0706",
  },
  {
    id: "rc002",
    number: "RC202607002",
    date: "2026-07-05",
    purchaseOrderId: "po002",
    vendorId: "vend002",
    eventId: "WD001",
    lines: [
      {
        id: "rcl002",
        description: "Rangka Reusable Baru",
        qty: 1,
        unit: "unit",
        unitPrice: 8_000_000,
        total: 8_000_000,
      },
    ],
    total: 8_000_000,
    status: "billed",
    invoiceNumber: "INVBKB0705",
  },
  {
    id: "rc003",
    number: "RC202607003",
    date: "2026-07-19",
    purchaseOrderId: "po003",
    vendorId: "vend003",
    eventId: "WD001",
    lines: [
      {
        id: "rcl003",
        description: "Sewa Kursi Tambahan & Tenda",
        qty: 1,
        unit: "paket",
        unitPrice: 6_000_000,
        total: 6_000_000,
      },
    ],
    total: 6_000_000,
    status: "billed",
    invoiceNumber: "INVVRJ0719",
  },
  {
    id: "rc004",
    number: "RC202608001",
    date: "2026-08-03",
    purchaseOrderId: "po004",
    vendorId: "vend007",
    eventId: "WD003",
    lines: [
      {
        id: "rcl004",
        description: "Kain Tile Sekali Pakai (penerimaan parsial)",
        skuId: "skuktn001",
        qty: 50,
        unit: "meter",
        unitPrice: 10_000,
        total: 500_000,
      },
    ],
    total: 500_000,
    status: "accrued",
  },
]

export const rentalOrders: RentalOrder[] = [
  {
    id: "rental001",
    number: "RO202607001",
    vendorId: "vend003",
    eventId: "WD001",
    startDate: "2026-07-19",
    endDate: "2026-07-21",
    status: "returned",
    lines: [
      {
        id: "rl001",
        description: "Sewa Kursi Tambahan",
        qty: 50,
        unit: "unit",
        unitPrice: 60_000,
        total: 3_000_000,
      },
      {
        id: "rl002",
        description: "Sewa Tenda",
        qty: 1,
        unit: "unit",
        unitPrice: 3_000_000,
        total: 3_000_000,
      },
    ],
    total: 6_000_000,
    deposit: 0,
    depositStatus: "returned",
    returnCondition: "good",
    returnNotes: "Seluruh barang kembali lengkap.",
  },
  {
    id: "rental002",
    number: "RO202608001",
    vendorId: "vend003",
    eventId: "WD005",
    startDate: "2026-09-17",
    endDate: "2026-09-19",
    status: "active",
    lines: [
      {
        id: "rl003",
        description: "Sewa Tenda & Panggung",
        qty: 1,
        unit: "paket",
        unitPrice: 9_000_000,
        total: 9_000_000,
      },
    ],
    total: 9_000_000,
    deposit: 2_000_000,
    depositStatus: "held",
  },
]

export function getPurchaseOrderById(id: string) {
  return purchaseOrders.find((order) => order.id === id)
}

export function getRentalOrderById(id: string) {
  return rentalOrders.find((order) => order.id === id)
}
