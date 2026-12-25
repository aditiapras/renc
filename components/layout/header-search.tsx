"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeftRight,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Coins,
  FileBarChart,
  FileText,
  Landmark,
  LayoutDashboard,
  Package,
  Receipt,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Target,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

const searchItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Event", href: "/events?tabs=events", icon: CalendarDays },
  { label: "Customers", href: "/events?tabs=customers", icon: Users },
  { label: "Inventory", href: "/inventory?tabs=overview", icon: Package },
  { label: "Items (SKU)", href: "/inventory?tabs=items", icon: Boxes },
  { label: "Stock Movements", href: "/inventory?tabs=movements", icon: ArrowLeftRight },
  { label: "Stock Count", href: "/inventory?tabs=opname", icon: ClipboardCheck },
  { label: "Warehouse / Field", href: "/inventory?tabs=warehouse", icon: Package },
  { label: "Purchasing & Vendors", href: "/purchasing?tabs=overview", icon: ShoppingCart },
  { label: "Purchase Orders", href: "/purchasing?tabs=orders", icon: ShoppingCart },
  { label: "Goods/Service Receipts", href: "/purchasing?tabs=receipts", icon: Receipt },
  { label: "Vendor Rentals", href: "/purchasing?tabs=rentals", icon: Truck },
  { label: "Vendors", href: "/purchasing?tabs=vendors", icon: Building2 },
  { label: "Finance", href: "/finance?tabs=overview", icon: Wallet },
  { label: "Cash/Bank Transactions", href: "/finance?tabs=transactions", icon: Wallet },
  { label: "Receivables & DP", href: "/finance?tabs=receivables", icon: Receipt },
  { label: "Payables & Deposits", href: "/finance?tabs=payables", icon: Receipt },
  { label: "Bank Reconciliation", href: "/finance?tabs=reconciliation", icon: Scale },
  { label: "Journals", href: "/finance?tabs=journals", icon: FileText },
  { label: "Accounting Periods", href: "/finance?tabs=periods", icon: Clock },
  { label: "Assets", href: "/assets?tabs=list", icon: Boxes },
  { label: "Asset Reservations", href: "/assets?tabs=reservations", icon: CalendarCheck },
  { label: "Asset Maintenance", href: "/assets?tabs=maintenance", icon: Wrench },
  { label: "Depreciation", href: "/assets?tabs=depreciation", icon: Coins },
  { label: "Cost Recovery", href: "/assets?tabs=cost-recovery", icon: Target },
  { label: "Reports", href: "/reports?tabs=events", icon: FileBarChart },
  { label: "Profit & Loss Report", href: "/reports?tabs=profit-loss", icon: TrendingUp },
  { label: "Balance Sheet", href: "/reports?tabs=balance-sheet", icon: Scale },
  { label: "Cash Flow", href: "/reports?tabs=cash-flow", icon: Wallet },
  { label: "Asset & Recovery Report", href: "/reports?tabs=assets", icon: Boxes },
  { label: "Settings", href: "/settings?tabs=general", icon: Settings },
  { label: "Users & Roles", href: "/settings?tabs=users", icon: Users },
  { label: "Accounts & Ledger", href: "/settings?tabs=accounts", icon: Landmark },
  { label: "Master Data", href: "/settings?tabs=master", icon: FileText },
  { label: "Audit Trail", href: "/settings?tabs=audit", icon: ShieldCheck },
]

export function HeaderSearch() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  return (
    <>
      <InputGroup
        className="w-44 cursor-pointer sm:w-56"
        onClick={() => setOpen(true)}
      >
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          readOnly
          placeholder="Search or Ctrl + K or ⌘ + K"
          aria-label="Search or Ctrl + K or ⌘ + K"
          className="cursor-pointer"
        />
      </InputGroup>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search Pages"
        description="Search pages or modules to open."
      >
        <Command>
          <CommandInput placeholder="Search pages..." />
          <CommandList>
            <CommandEmpty>No matching pages.</CommandEmpty>
            <CommandGroup heading="Navigation">
              {searchItems.map((item) => (
                <CommandItem
                  key={item.href}
                  value={`${item.label} ${item.href}`}
                  onSelect={() => {
                    setOpen(false)
                    router.push(item.href)
                  }}
                >
                  <item.icon />
                  {item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
