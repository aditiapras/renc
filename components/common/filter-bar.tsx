"use client"

import * as React from "react"
import { Search } from "lucide-react"
import { cn } from "cn"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export type FilterBarOption = {
  label: string
  value: string
}

export type FilterBarFilter = {
  key: string
  label: string
  value: string
  options: FilterBarOption[]
  onChange: (value: string) => void
  placeholder?: string
}

export type FilterBarProps = {
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  filters?: FilterBarFilter[]
  actions?: React.ReactNode
  className?: string
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters = [],
  actions,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className
      )}
    >
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {onSearchChange && (
          <InputGroup className="max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={searchValue ?? ""}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </InputGroup>
        )}
        {filters.map((filter) => (
          <Select
            key={filter.key}
            value={filter.value}
            onValueChange={(value) => {
              if (value) filter.onChange(value)
            }}
          >
            <SelectTrigger
              className="min-w-36 bg-background"
              aria-label={filter.placeholder ?? filter.label}
            >
              <SelectValue>
                {(value) =>
                  filter.options.find((option) => option.value === value)
                    ?.label ?? filter.placeholder ?? filter.label
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="p-1">
              {filter.options.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className="text-muted-foreground data-[selected]:text-foreground data-[highlighted]:text-foreground"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
