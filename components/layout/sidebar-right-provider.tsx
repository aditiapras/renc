"use client"

import * as React from "react"

const SIDEBAR_RIGHT_COOKIE_NAME = "sidebar_right_state"
const SIDEBAR_RIGHT_STORAGE_KEY = "sidebar_right_open"
const SIDEBAR_RIGHT_COOKIE_MAX_AGE = 60 * 60 * 24 * 7

type SidebarRightContextValue = {
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
  toggle: () => void
}

const SidebarRightContext = React.createContext<SidebarRightContextValue | null>(
  null
)

export function SidebarRightProvider({
  defaultOpen = false,
  open: openProp,
  onOpenChange: setOpenProp,
  children,
}: {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}) {
  const [_open, _setOpen] = React.useState(defaultOpen)
  const open = openProp ?? _open

  const setOpen: React.Dispatch<React.SetStateAction<boolean>> =
    React.useCallback(
      (value) => {
        const openState = typeof value === "function" ? value(open) : value
        if (setOpenProp) {
          setOpenProp(openState)
        } else {
          _setOpen(openState)
        }

        document.cookie = `${SIDEBAR_RIGHT_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_RIGHT_COOKIE_MAX_AGE}`
        window.localStorage.setItem(
          SIDEBAR_RIGHT_STORAGE_KEY,
          String(openState)
        )
      },
      [setOpenProp, open]
    )

  const toggle = React.useCallback(() => setOpen((prev) => !prev), [setOpen])

  const value = React.useMemo(
    () => ({ open, setOpen, toggle }),
    [open, setOpen, toggle]
  )

  return (
    <SidebarRightContext.Provider value={value}>
      {children}
    </SidebarRightContext.Provider>
  )
}

export function useSidebarRight() {
  const context = React.useContext(SidebarRightContext)
  if (!context) {
    throw new Error("useSidebarRight must be used inside SidebarRightProvider")
  }
  return context
}
