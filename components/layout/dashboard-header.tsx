"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { LogOut, User } from "lucide-react"

import { setLocale } from "@/lib/actions/locale"

import { AppBreadcrumb } from "@/components/layout/app-breadcrumb"
import { NotificationsPopover } from "@/components/layout/notifications-popover"
import { useSidebarRight } from "@/components/layout/sidebar-right-provider"
import { HeaderSearch } from "@/components/layout/header-search"
import { uiAvatarUrl } from "@/lib/avatar"
import { RoleSwitcher } from "@/components/layout/role-switcher"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Sparkles as SparklesDuotone } from "@keyline-icons/react/duotone"
import { Language } from "@keyline-icons/react"

export function DashboardHeader() {
  const { open, toggle } = useSidebarRight()
  const locale = useLocale()
  const t = useTranslations()
  const router = useRouter()

  const changeLocale = async (value: string) => {
    await setLocale(value)
    router.refresh()
  }

  return (
    <header className="flex sticky top-0 z-20 border-b h-12 shrink-0 items-center justify-between gap-2 bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex items-center gap-2 px-4">
        <SidebarTrigger className="-ml-1" />
        <Suspense fallback={null}>
          <AppBreadcrumb />
        </Suspense>
      </div>
      <div className="flex items-center gap-2 px-4">
        <HeaderSearch />
        <Button
          variant="outline"
          className="hidden lg:inline-flex"
          onClick={toggle}
        // aria-expanded={open}
        >
          {t("header.askAi")} <SparklesDuotone />
        </Button>
        <NotificationsPopover />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label="Profile menu"
                className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            }
          >
            <Avatar>
              <AvatarImage src="https://i.pravatar.cc/150?u=a042581f4e29026704d" alt="Rina Wijaya" />
              <AvatarFallback>RD</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5">
                  <Avatar>
                    <AvatarImage
                      src="https://i.pravatar.cc/150?u=a042581f4e29026704d"
                      alt="Rina Wijaya"
                    />
                    <AvatarFallback>RD</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="font-medium">Owner</span>
                    <span className="text-xs text-muted-foreground">
                      owner@rencanadekorasi.id
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/settings" />}>
                <User />
                {t("header.profileSettings")}
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Language />
                  {t("language.label")}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent className="w-48">
                    <DropdownMenuLabel>{t("language.select")}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={locale}
                      onValueChange={changeLocale}
                    >
                      <DropdownMenuRadioItem value="en">
                        🇬🇧 {t("language.en")}
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="id">
                        🇮🇩 {t("language.id")}
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
              <DropdownMenuItem
                variant="destructive"
                render={<Link href="/login" />}
              >
                <LogOut />
                {t("header.signOut")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
