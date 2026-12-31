"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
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
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

const searchItems = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "events", href: "/events?tabs=events", icon: CalendarDays },
  { key: "customers", href: "/events?tabs=customers", icon: Users },
  { key: "purchasingOverview", href: "/purchasing?tabs=overview", icon: ShoppingCart },
  { key: "purchaseOrders", href: "/purchasing?tabs=orders", icon: ShoppingCart },
  { key: "receipts", href: "/purchasing?tabs=receipts", icon: Receipt },
  { key: "rentals", href: "/purchasing?tabs=rentals", icon: Truck },
  { key: "vendors", href: "/purchasing?tabs=vendors", icon: Building2 },
  { key: "financeOverview", href: "/finance?tabs=overview", icon: Wallet },
  { key: "transactions", href: "/finance?tabs=transactions", icon: Wallet },
  { key: "receivables", href: "/finance?tabs=receivables", icon: Receipt },
  { key: "payables", href: "/finance?tabs=payables", icon: Receipt },
  { key: "reconciliation", href: "/finance?tabs=reconciliation", icon: Scale },
  { key: "journals", href: "/finance?tabs=journals", icon: FileText },
  { key: "periods", href: "/finance?tabs=periods", icon: Clock },
  { key: "assets", href: "/assets?tabs=list", icon: Boxes },
  { key: "reservations", href: "/assets?tabs=reservations", icon: CalendarCheck },
  { key: "maintenance", href: "/assets?tabs=maintenance", icon: Wrench },
  { key: "depreciation", href: "/assets?tabs=depreciation", icon: Coins },
  { key: "costRecovery", href: "/assets?tabs=cost-recovery", icon: Target },
  { key: "reports", href: "/reports?tabs=events", icon: FileBarChart },
  { key: "profitLoss", href: "/reports?tabs=profit-loss", icon: TrendingUp },
  { key: "balanceSheet", href: "/reports?tabs=balance-sheet", icon: Scale },
  { key: "cashFlow", href: "/reports?tabs=cash-flow", icon: Wallet },
  { key: "assetRecovery", href: "/reports?tabs=assets", icon: Boxes },
  { key: "settings", href: "/settings?tabs=general", icon: Settings },
  { key: "users", href: "/settings?tabs=users", icon: Users },
  { key: "accounts", href: "/settings?tabs=accounts", icon: Landmark },
  { key: "master", href: "/settings?tabs=master", icon: FileText },
  { key: "audit", href: "/settings?tabs=audit", icon: ShieldCheck },
]

export function HeaderSearch() {
  const router = useRouter()
  const t = useTranslations("search")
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
        className="hidden w-44 cursor-pointer sm:w-56 lg:flex"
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
      <Button
        variant="outline"
        size="icon"
        aria-label="Search"
        className="lg:hidden"
        onClick={() => setOpen(true)}
      >
        <Search />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t("title")}
        description={t("description")}
      >
        <Command>
          <CommandInput placeholder={t("placeholder")} />
          <CommandList>
            <CommandEmpty>{t("empty")}</CommandEmpty>
            <CommandGroup heading={t("group")}>
              {searchItems.map((item) => {
                const label = t(`items.${item.key}`)
                return (
                  <CommandItem
                    key={item.href}
                    value={`${label} ${item.href}`}
                    onSelect={() => {
                      setOpen(false)
                      router.push(item.href)
                    }}
                  >
                    <item.icon />
                    {label}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
