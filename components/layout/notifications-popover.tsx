"use client"

import * as React from "react"
import {
  Bell,
  Boxes,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Receipt,
  Scale,
  TriangleAlert,
  Truck,
  type LucideIcon,
} from "lucide-react"

import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"

type NotificationItem = {
  id: string
  title: string
  description: string
  time: string
  icon: LucideIcon
  tone: "info" | "warning" | "danger" | "success"
  unread?: boolean
}

const notifications: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Reservation conflict",
    description: "WD005 overlaps with an existing asset reservation.",
    time: "5 minutes ago",
    icon: TriangleAlert,
    tone: "danger",
    unread: true,
  },
  {
    id: "notif-2",
    title: "Unmatched bank transaction",
    description: "ADM0731 needs review in bank reconciliation.",
    time: "20 minutes ago",
    icon: Receipt,
    tone: "warning",
    unread: true,
  },
  {
    id: "notif-3",
    title: "Rental not returned",
    description: "RO202607001 is still active past the return date.",
    time: "1 hour ago",
    icon: Truck,
    tone: "warning",
    unread: true,
  },
  {
    id: "notif-4",
    title: "Low stock",
    description: "3 SKUs are below the minimum stock level.",
    time: "2 hours ago",
    icon: Boxes,
    tone: "warning",
    unread: true,
  },
  {
    id: "notif-5",
    title: "Invoice due soon",
    description: "INVWD00201 is due on Aug 15, 2026.",
    time: "4 hours ago",
    icon: Clock,
    tone: "info",
    unread: false,
  },
  {
    id: "notif-6",
    title: "Journal posted",
    description: "J2026070018 was posted successfully.",
    time: "Yesterday",
    icon: CheckCircle2,
    tone: "success",
    unread: false,
  },
  {
    id: "notif-7",
    title: "Balance sheet balanced",
    description: "Assets equal liabilities plus equity for July 2026.",
    time: "Yesterday",
    icon: Scale,
    tone: "success",
    unread: false,
  },
  {
    id: "notif-8",
    title: "Event completed",
    description: "WD001 service completion is ready for review.",
    time: "2 days ago",
    icon: CalendarCheck,
    tone: "success",
    unread: false,
  },
]

const toneClasses: Record<NotificationItem["tone"], BadgeVariant> = {
  info: "secondary-sky",
  warning: "secondary-amber",
  danger: "secondary-rose",
  success: "secondary-emerald",
}

export function NotificationsPopover() {
  const unreadCount = notifications.filter((item) => item.unread).length

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label={`Notifications (${unreadCount} unread)`}
          />
        }
      >
        <Bell />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 gap-0">
        <PopoverHeader className="border-b px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <PopoverTitle className="text-sm font-medium">
              Notifications
            </PopoverTitle>
            <Badge variant="outline-slate">{unreadCount} unread</Badge>
          </div>
        </PopoverHeader>

        <div className="max-h-80 overflow-y-auto no-scrollbar p-2">
          {notifications.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.id}
                className="flex gap-3 p-2 last:border-b-0 hover:bg-muted/30 rounded-lg"
              >
                <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">
                      {item.title}
                    </p>
                    {item.unread && (
                      <span className="size-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant={toneClasses[item.tone]}>{item.time}</Badge>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
