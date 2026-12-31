"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import {
  Boxes,
  CalendarDays,
  FileBarChart,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Wallet,
} from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Blocks, CalendarDaysIcon, Coins, House, PackageIcon, ShoppingBag, SquareBarChartHorizontalEnd } from "@keyline-icons/react"

type NavItem = {
  titleKey: string
  url: string
  icon: React.ReactNode
}

const navItems: NavItem[] = [
  {
    titleKey: "dashboard",
    url: "/dashboard",
    icon: <House />,
  },
  {
    titleKey: "events",
    url: "/events",
    icon: <CalendarDaysIcon />,
  },
  {
    titleKey: "purchasing",
    url: "/purchasing",
    icon: <ShoppingBag />,
  },
  {
    titleKey: "finance",
    url: "/finance",
    icon: <Coins />,
  },
  {
    titleKey: "assets",
    url: "/assets",
    icon: <Blocks />,
  },
  {
    titleKey: "reports",
    url: "/reports",
    icon: <SquareBarChartHorizontalEnd />,
  },
  {
    titleKey: "settings",
    url: "/settings",
    icon: <Settings />,
  },
]

function isUrlActive(pathname: string, url: string) {
  if (url === "/dashboard") return pathname === url
  return pathname === url || pathname.startsWith(`${url}/`)
}

export function SidebarNav() {
  const pathname = usePathname()
  const t = useTranslations("nav")

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-sm">{t("mainMenu")}</SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {navItems.map((item) => {
          const title = t(item.titleKey)
          const isActive = isUrlActive(pathname, item.url)
          return (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton
                tooltip={title}
                isActive={isActive}
                className={`text-sm font-medium rounded-l-none border-l-2 border-transparent ${isActive ? "bg-sidebar-accent text-foreground border-emerald-500" : "text-muted-foreground"}`}
                render={<Link href={item.url} />}
              >
                {item.icon}
                <span>{title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
