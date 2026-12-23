"use client"

import { ChevronsUpDownIcon, ShieldCheckIcon } from "lucide-react"

import { roleLabels, useRole } from "@/components/layout/role-provider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { UserRole } from "@/lib/dummy-data/types"

const roles: UserRole[] = [
  "owner",
  "event_admin",
  "warehouse",
  "finance",
  "auditor",
]

export function RoleSwitcher() {
  const { role, setRole } = useRole()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            aria-label="Simulasi peran pengguna"
            className="gap-1.5"
          />
        }
      >
        <ShieldCheckIcon className="size-3.5 text-muted-foreground" />
        <span className="hidden text-xs font-medium sm:inline">
          {roleLabels[role]}
        </span>
        <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>Simulasi peran</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={role}
          onValueChange={(value) => setRole(value as UserRole)}
        >
          {roles.map((item) => (
            <DropdownMenuRadioItem key={item} value={item}>
              {roleLabels[item]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
