import { uiAvatarUrl } from "@/lib/avatar"
import type {
  CashAccount,
  CostCategory,
  Customer,
  LedgerAccount,
  Location,
  PolicySettings,
  Unit,
  User,
  Vendor,
} from "./types"

export const users: User[] = [
  {
    id: "usr1",
    name: "Rina Wijaya",
    email: "rina@rencanadekorasi.id",
    role: "owner",
    active: true,
  },
  {
    id: "usr2",
    name: "Dimas Prakoso",
    email: "dimas@rencanadekorasi.id",
    role: "event_admin",
    active: true,
  },
  {
    id: "usr3",
    name: "Agus Setiawan",
    email: "agus@rencanadekorasi.id",
    role: "warehouse",
    active: true,
  },
  {
    id: "usr4",
    name: "Sinta Maharani",
    email: "sinta@rencanadekorasi.id",
    role: "finance",
    active: true,
  },
  {
    id: "usr5",
    name: "Bambang Auditor",
    email: "auditor@rencanadekorasi.id",
    role: "auditor",
    active: true,
  },
]

export const customers: Customer[] = [
  {
    id: "cust001",
    name: "Andi & Sari",
    avatarUrl: uiAvatarUrl("Andi & Sari"),
    phone: "0812-1111-0001",
    email: "andi.sari@example.com",
    address: "Jl. Dago No. 10, Bandung",
  },
  {
    id: "cust002",
    name: "Budi & Rina",
    avatarUrl: uiAvatarUrl("Budi & Rina"),
    phone: "0812-1111-0002",
    email: "budi.rina@example.com",
    address: "Jl. Setiabudi No. 22, Bandung",
  },
  {
    id: "cust003",
    name: "Dewi & Rizky",
    avatarUrl: uiAvatarUrl("Dewi & Rizky"),
    phone: "0812-1111-0003",
    email: "dewi.rizky@example.com",
    address: "Jl. Asia Afrika No. 8, Bandung",
  },
  {
    id: "cust004",
    name: "Eko & Maya",
    avatarUrl: uiAvatarUrl("Eko & Maya"),
    phone: "0812-1111-0004",
    email: "eko.maya@example.com",
    address: "Jl. Cibiru No. 5, Bandung",
  },
  {
    id: "cust005",
    name: "Fajar & Lina",
    avatarUrl: uiAvatarUrl("Fajar & Lina"),
    phone: "0812-1111-0005",
    email: "fajar.lina@example.com",
    address: "Jl. Pajajaran No. 17, Bogor",
  },
  {
    id: "cust006",
    name: "Gilang & Putri",
    avatarUrl: uiAvatarUrl("Gilang & Putri"),
    phone: "0812-1111-0006",
    email: "gilang.putri@example.com",
    address: "Jl. Kolonel Masturi No. 3, Cimahi",
  },
  {
    id: "cust007",
    name: "Hasan & Nadia",
    avatarUrl: uiAvatarUrl("Hasan & Nadia"),
    phone: "0812-1111-0007",
    email: "hasan.nadia@example.com",
    address: "Jl. Braga No. 12, Bandung",
  },
]

export const vendors: Vendor[] = [
  {
    id: "vend001",
    code: "V001",
    name: "Toko Bunga Lestari",
    category: "supplier",
    contactName: "Ibu Lestari",
    phone: "0813-2222-0001",
    address: "Pasar Bunga Cihideung, Bandung",
    openingPayable: 0,
  },
  {
    id: "vend002",
    code: "V002",
    name: "Bengkel Karya Besi",
    category: "supplier",
    contactName: "Pak Karya",
    phone: "0813-2222-0002",
    address: "Jl. Soekarno Hatta No. 210, Bandung",
    openingPayable: 0,
  },
  {
    id: "vend003",
    code: "V003",
    name: "Vendor Rental Jaya",
    category: "rental",
    contactName: "Pak Jaya",
    phone: "0813-2222-0003",
    address: "Jl. Kiaracondong No. 45, Bandung",
    openingPayable: 0,
  },
  {
    id: "vend004",
    code: "V004",
    name: "Florist Anggrek",
    category: "florist",
    contactName: "Mbak Anggi",
    phone: "0813-2222-0004",
    address: "Jl. Sukajadi No. 88, Bandung",
    openingPayable: 0,
  },
  {
    id: "vend005",
    code: "V005",
    name: "Trans Jaya Logistik",
    category: "transport",
    contactName: "Pak Dedi",
    phone: "0813-2222-0005",
    address: "Jl. Cibaduyut No. 19, Bandung",
    openingPayable: 0,
  },
  {
    id: "vend006",
    code: "V006",
    name: "Kru Dekorasi Lepas",
    category: "crew",
    contactName: "Koordinator Yudi",
    phone: "0813-2222-0006",
    address: "Bandung",
    openingPayable: 0,
  },
  {
    id: "vend007",
    code: "V007",
    name: "Toko Kain Makmur",
    category: "supplier",
    contactName: "Ibu Makmur",
    phone: "0813-2222-0007",
    address: "Jl. Cigondewah No. 7, Bandung",
    openingPayable: 0,
  },
]

export const locations: Location[] = [
  {
    id: "loc001",
    code: "GDUTAMA",
    name: "Gudang Utama",
    type: "warehouse",
  },
  {
    id: "loc002",
    code: "GDCABANG",
    name: "Gudang Cabang",
    type: "warehouse",
  },
  {
    id: "loc003",
    code: "EVENTWD001",
    name: "Lokasi Event WD001",
    type: "event",
  },
]

export const units: Unit[] = [
  { id: "unitpcs", code: "PCS", name: "Pieces" },
  { id: "unitikat", code: "IKT", name: "Ikat" },
  { id: "unitbuah", code: "BUAH", name: "Buah" },
  { id: "unitroll", code: "ROLL", name: "Roll" },
  { id: "unitbatang", code: "BTG", name: "Batang" },
  { id: "unitmeter", code: "MTR", name: "Meter" },
  { id: "unitset", code: "SET", name: "Set" },
  { id: "unitunit", code: "UNIT", name: "Unit" },
  {
    id: "unitdus",
    code: "DUS",
    name: "Dus (isi 12)",
    baseUnitId: "unitbuah",
    conversionFactor: 12,
  },
]

export const costCategories: CostCategory[] = [
  { id: "catbahan", code: "C01", name: "Bahan Consumables", group: "consumable" },
  { id: "catflorist", code: "C02", name: "Jasa Florist", group: "service" },
  { id: "catkru", code: "C03", name: "Upah Kru", group: "labor" },
  { id: "cattransport", code: "C04", name: "Transportasi", group: "transport" },
  { id: "catkonsumsi", code: "C05", name: "Konsumsi Kru", group: "labor" },
  { id: "catrental", code: "C06", name: "Rental Barang", group: "rental" },
  { id: "catoverhead", code: "C07", name: "Overhead Operasional", group: "overhead" },
  { id: "cataset", code: "C08", name: "Pembelian Aset", group: "asset" },
]

export const cashAccounts: CashAccount[] = [
  {
    id: "cashbca",
    code: "11100",
    name: "BCA Operasional",
    type: "bank",
    openingBalance: 15_000_000,
  },
  {
    id: "cashmandiri",
    code: "11200",
    name: "Mandiri Bisnis",
    type: "bank",
    openingBalance: 0,
  },
  {
    id: "cashkaskecil",
    code: "11300",
    name: "Kas Kecil",
    type: "cash",
    openingBalance: 0,
  },
]

export const ledgerAccounts: LedgerAccount[] = [
  {
    id: "acckas",
    code: "1100",
    name: "Kas & Bank",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "accpiutang",
    code: "1200",
    name: "Piutang Pelanggan",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "accpersediaan",
    code: "1300",
    name: "Persediaan Consumables",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "accpdp",
    code: "1400",
    name: "Pekerjaan Dalam Proses (PDP)",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "accasettetap",
    code: "1500",
    name: "Aset Tetap",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "accakumpenyusutan",
    code: "1590",
    name: "Akumulasi Penyusutan",
    type: "asset",
    normalBalance: "credit",
  },
  {
    id: "accdepositvendor",
    code: "1600",
    name: "Deposit Vendor",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "accutangvendor",
    code: "2100",
    name: "Utang Vendor",
    type: "liability",
    normalBalance: "credit",
  },
  {
    id: "accakrual",
    code: "2200",
    name: "Beban Akrual",
    type: "liability",
    normalBalance: "credit",
  },
  {
    id: "accuangmuka",
    code: "2300",
    name: "Uang Muka Pelanggan (DP)",
    type: "liability",
    normalBalance: "credit",
  },
  {
    id: "accmodal",
    code: "3100",
    name: "Modal Disetor",
    type: "equity",
    normalBalance: "credit",
  },
  {
    id: "acclabaditahan",
    code: "3200",
    name: "Laba Ditahan",
    type: "equity",
    normalBalance: "credit",
  },
  {
    id: "accdividen",
    code: "3300",
    name: "Dividen",
    type: "equity",
    normalBalance: "debit",
  },
  {
    id: "accpendapatanevent",
    code: "4100",
    name: "Pendapatan Event",
    type: "revenue",
    normalBalance: "credit",
  },
  {
    id: "accpendapatanpembatalan",
    code: "4200",
    name: "Pendapatan Pembatalan",
    type: "revenue",
    normalBalance: "credit",
  },
  {
    id: "acchpp",
    code: "5100",
    name: "HPP Event",
    type: "expense",
    normalBalance: "debit",
  },
  {
    id: "accoverhead",
    code: "5200",
    name: "Beban Overhead Operasional",
    type: "expense",
    normalBalance: "debit",
  },
  {
    id: "accpenyusutan",
    code: "5300",
    name: "Beban Penyusutan",
    type: "expense",
    normalBalance: "debit",
  },
  {
    id: "accbebanlain",
    code: "5400",
    name: "Beban Operasional Lain",
    type: "expense",
    normalBalance: "debit",
  },
  {
    id: "accbebanbank",
    code: "5500",
    name: "Beban Administrasi Bank",
    type: "expense",
    normalBalance: "debit",
  },
  {
    id: "accbebanpdphangus",
    code: "5600",
    name: "Beban PDP Hangus",
    type: "expense",
    normalBalance: "debit",
  },
]

export const policy: PolicySettings = {
  currency: "IDR",
  timezone: "Asia/Jakarta",
  capitalizationThreshold: 1_000_000,
  dpPolicy: "forfeited",
  depreciationTreatment: "period_expense",
  revenueRecognition: "on_service_completion",
  inventoryValuation: "moving_average",
}

export function getCustomerById(id: string) {
  return customers.find((customer) => customer.id === id)
}

export function getVendorById(id: string) {
  return vendors.find((vendor) => vendor.id === id)
}

export function getLocationById(id: string) {
  return locations.find((location) => location.id === id)
}

export function getCashAccountById(id: string) {
  return cashAccounts.find((account) => account.id === id)
}

export function getLedgerAccountById(id: string) {
  return ledgerAccounts.find((account) => account.id === id)
}
