"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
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
  title: string
  url: string
  icon: React.ReactNode
}

const navItems: NavItem[] = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: <House />,
  },
  {
    title: "Event",
    url: "/events",
    icon: <CalendarDaysIcon />,
  },
  {
    title: "Inventory",
    url: "/inventory",
    icon: <PackageIcon />,
  },
  {
    title: "Purchasing & Vendors",
    url: "/purchasing",
    icon: <ShoppingBag />,
  },
  {
    title: "Finance",
    url: "/finance",
    icon: <Coins />,
  },
  {
    title: "Assets",
    url: "/assets",
    icon: <Blocks />,
  },
  {
    title: "Reports",
    url: "/reports",
    icon: <SquareBarChartHorizontalEnd />,
  },
  {
    title: "Settings",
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

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-sm">Main Menu</SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {navItems.map((item) => {
          const isActive = isUrlActive(pathname, item.url)
          return (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton
                tooltip={item.title}
                isActive={isActive}
                className={`text-sm font-medium rounded-l-none border-l-2 border-transparent ${isActive ? "bg-sidebar-accent text-foreground border-emerald-500" : "text-muted-foreground"}`}
                render={<Link href={item.url} />}
              >
                {item.icon}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
