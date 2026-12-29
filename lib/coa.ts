import type { CostCategory, LedgerAccount } from "@/lib/dummy-data/types"

export const defaultCostCategories: CostCategory[] = [
  { id: "catbahan", code: "C01", name: "Bahan Consumables", group: "consumable" },
  { id: "catflorist", code: "C02", name: "Jasa Florist", group: "service" },
  { id: "catkru", code: "C03", name: "Upah Kru", group: "labor" },
  { id: "cattransport", code: "C04", name: "Transportasi", group: "transport" },
  { id: "catkonsumsi", code: "C05", name: "Konsumsi Kru", group: "labor" },
  { id: "catrental", code: "C06", name: "Rental Barang", group: "rental" },
  { id: "catoverhead", code: "C07", name: "Overhead Operasional", group: "overhead" },
  { id: "cataset", code: "C08", name: "Pembelian Aset", group: "asset" },
]

export const defaultLedgerAccounts: LedgerAccount[] = [
  { id: "acckas", code: "1100", name: "Kas & Bank", type: "asset", normalBalance: "debit" },
  { id: "accpiutang", code: "1200", name: "Piutang Pelanggan", type: "asset", normalBalance: "debit" },
  { id: "accjaminan", code: "1300", name: "Uang Jaminan Vendor", type: "asset", normalBalance: "debit" },
  { id: "accpdp", code: "1400", name: "PDP (Pekerjaan Dalam Proses)", type: "asset", normalBalance: "debit" },
  { id: "accaset", code: "1500", name: "Aset Tetap", type: "asset", normalBalance: "debit" },
  { id: "accakumpenyusutan", code: "1510", name: "Akumulasi Penyusutan", type: "asset", normalBalance: "credit" },
  { id: "accdp", code: "2100", name: "Uang Muka Pelanggan (DP)", type: "liability", normalBalance: "credit" },
  { id: "accutangvendor", code: "2200", name: "Utang Vendor", type: "liability", normalBalance: "credit" },
  { id: "accakrual", code: "2300", name: "Biaya Akrual", type: "liability", normalBalance: "credit" },
  { id: "accmodal", code: "3100", name: "Modal Disetor", type: "equity", normalBalance: "credit" },
  { id: "accprive", code: "3200", name: "Prive / Dividen", type: "equity", normalBalance: "debit" },
  { id: "accearnings", code: "3900", name: "Laba Berjalan", type: "equity", normalBalance: "credit" },
  { id: "accpendapatan", code: "4100", name: "Pendapatan Event", type: "revenue", normalBalance: "credit" },
  { id: "accdiskon", code: "4150", name: "Diskon Pendapatan", type: "revenue", normalBalance: "debit" },
  { id: "accpembatalan", code: "4200", name: "Pendapatan Pembatalan", type: "revenue", normalBalance: "credit" },
  { id: "accpendapatanlain", code: "4300", name: "Pendapatan Lain", type: "revenue", normalBalance: "credit" },
  { id: "acchpp", code: "5100", name: "HPP Event", type: "expense", normalBalance: "debit" },
  { id: "accpenyusutan", code: "5200", name: "Beban Penyusutan", type: "expense", normalBalance: "debit" },
  { id: "accoverhead", code: "6100", name: "Beban Operasional / Overhead", type: "expense", normalBalance: "debit" },
  { id: "accpemasaran", code: "6200", name: "Beban Pemasaran", type: "expense", normalBalance: "debit" },
  { id: "accperawatan", code: "6300", name: "Beban Perawatan Aset", type: "expense", normalBalance: "debit" },
  { id: "accselisih", code: "6400", name: "Beban Selisih Stok", type: "expense", normalBalance: "debit" },
  { id: "accwiphangus", code: "6500", name: "Beban WIP Hangus", type: "expense", normalBalance: "debit" },
]
