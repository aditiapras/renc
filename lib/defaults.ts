import type { ItemCategory, Location, Unit } from "@/lib/dummy-data/types"

export const defaultItemCategories: ItemCategory[] = [
  { id: "icatfreshflower", code: "IC01", name: "Fresh Flower" },
  { id: "icatoasis", code: "IC02", name: "Oasis" },
  { id: "icatkain", code: "IC03", name: "Kain" },
  { id: "icatstage", code: "IC04", name: "Stage" },
  { id: "icatstyrofoam", code: "IC05", name: "Styrofoam" },
  { id: "icatatk", code: "IC06", name: "ATK" },
  { id: "icatcat", code: "IC07", name: "Cat" },
  { id: "icatlem", code: "IC08", name: "Lem" },
  { id: "icatkawat", code: "IC09", name: "Kawat" },
  { id: "icatlakban", code: "IC10", name: "Lakban" },
  { id: "icatkarpet", code: "IC11", name: "Karpet" },
]

export const defaultLocations: Location[] = [
  { id: "locsoreang", code: "GDG-SRG", name: "Gudang Soreang", type: "warehouse" },
  { id: "locbekasi", code: "GDG-BKS", name: "Gudang Bekasi", type: "warehouse" },
]

export const defaultUnits: Unit[] = [
  { id: "unitikat", code: "IKT", name: "ikat" },
  { id: "unitbuah", code: "BCH", name: "buah" },
  { id: "unitroll", code: "ROL", name: "roll" },
  { id: "unitbatang", code: "BTG", name: "batang" },
  { id: "unitmeter", code: "MTR", name: "meter" },
  { id: "unitunit", code: "UNT", name: "unit" },
  { id: "unitpaket", code: "PKT", name: "paket" },
  { id: "unitpcs", code: "PCS", name: "pcs" },
]
