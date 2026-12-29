"use client"

import * as React from "react"
import { Suspense } from "react"

import MessageChat, {
    type MessageChatProps,
} from "@/components/chat/message-chat"
import { useSidebarRight } from "@/components/layout/sidebar-right-provider"
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarRail,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { ArrowUp, BotCircle, BotCloud, History, MessagePlusIcon, Plus, X } from "@keyline-icons/react"
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
} from "@/components/ui/input-group"
import {
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { cn } from "cn"
import { MessagePlus } from "@keyline-icons/react/duotone"


const chatMessages: MessageChatProps[] = [
    {
        id: "msg-1",
        align: "end",
        variant: "outline",
        content: "Show me events with low margin this month.",
        time: "09:41",
    },
    {
        id: "msg-2",
        align: "start",
        variant: "transparent",
        content:
            "WD001 has a 49.3% gross margin. WD004 is still in inquiry with no costs recorded yet.",
        time: "09:41",
    },
    {
        id: "msg-3",
        align: "end",
        variant: "outline",
        content: "What needs attention in inventory?",
        time: "09:42",
    },
    {
        id: "msg-4",
        align: "start",
        variant: "transparent",
        content:
            "Three SKUs are below minimum stock. BNG001 has 4 bundles left against a minimum of 10.",
        time: "09:42",
    },
    {
        id: "msg-5",
        align: "end",
        variant: "outline",
        content: "Create a reservation reminder for WD005.",
        time: "09:43",
    },
    {
        id: "msg-6",
        align: "start",
        variant: "transparent",
        content:
            "Reminder drafted for the WD005 setup on Sep 5, 2026. There is one asset conflict to review.",
        time: "09:43",
    },
    {
        id: "msg-7",
        align: "end",
        variant: "outline",
        content: "Which bank lines are still unmatched?",
        time: "09:44",
    },
    {
        id: "msg-8",
        align: "start",
        variant: "transparent",
        content:
            "Two lines are unmatched on BCA: a transfer from Andi & Sari and an admin fee from the bank.",
        time: "09:44",
    },
    {
        id: "msg-9",
        align: "end",
        variant: "outline",
        content: "Any rentals that should have been returned?",
        time: "09:45",
    },
    {
        id: "msg-10",
        align: "start",
        variant: "transparent",
        content:
            "RO-001 from Vendor Rental Jaya is still active. The return date was Jul 21, 2026.",
        time: "09:45",
    },
    {
        id: "msg-11",
        align: "end",
        variant: "outline",
        content: "What about open purchase orders?",
        time: "09:46",
    },
    {
        id: "msg-12",
        align: "start",
        variant: "transparent",
        content:
            "Two purchase orders are still open. One receipt is unbilled and recorded as accrued expense.",
        time: "09:46",
    },
    {
        id: "msg-13",
        align: "end",
        variant: "outline",
        content: "Check asset reservations for conflicts next week.",
        time: "09:47",
    },
    {
        id: "msg-14",
        align: "start",
        variant: "transparent",
        content:
            "BDP001 is reserved for WD004 and WD005 on overlapping dates. The conflict is flagged on both records.",
        time: "09:47",
    },
    {
        id: "msg-15",
        align: "end",
        variant: "outline",
        content: "How much depreciation is posted this period?",
        time: "09:48",
    },
    {
        id: "msg-16",
        align: "start",
        variant: "transparent",
        content:
            "Depreciation for the period is Rp1,000,000 across fixed assets. It is recorded as a business period expense.",
        time: "09:48",
    },
    {
        id: "msg-17",
        align: "end",
        variant: "outline",
        content: "Which invoices are overdue?",
        time: "09:49",
    },
    {
        id: "msg-18",
        align: "start",
        variant: "transparent",
        content:
            "INV-WD-002 is overdue. INV-WD-001 is due on Aug 15, 2026 with Rp15,000,000 outstanding.",
        time: "09:49",
    },
    {
        id: "msg-19",
        align: "end",
        variant: "outline",
        content: "Summarize what I should review before closing the period.",
        time: "09:50",
    },
    {
        id: "msg-20",
        align: "start",
        variant: "transparent",
        content:
            "Review the two unmatched bank lines, the open rental deposit, the unbilled receipt, and the BDP001 conflict. Journals are balanced and the balance sheet is balanced.",
        time: "09:50",
    },
    {
        id: "msg-21",
        align: "end",
        variant: "outline",
        content: "Prepare the closing checklist for me.",
        time: "09:51",
    },
    {
        id: "msg-22",
        align: "start",
        variant: "transparent",
        content:
            "Checklist ready: bank reconciliation, receivables and deposits, payables and accruals, stock and WIP, depreciation, journal balance, then lock the period.",
        time: "09:51",
    },
    {
        id: "msg-23",
        align: "end",
        variant: "outline",
        content: "Show me cost recovery progress for the backdrop asset.",
        time: "09:52",
    },
    {
        id: "msg-24",
        align: "start",
        variant: "transparent",
        content:
            "BDP001 has recovered 60% of its target. Two more uses would bring it close to the internal payback target.",
        time: "09:52",
    },
    {
        id: "msg-25",
        align: "end",
        variant: "outline",
        content: "Thanks. Keep watching the low stock items.",
        time: "09:53",
    },
    {
        id: "msg-26",
        align: "start",
        variant: "transparent",
        content:
            "Noted. I will flag BNG001, ART001, and RNG002 when stock drops further or when a new event is confirmed.",
        time: "09:53",
    },
]

export function SidebarRight({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { open, setOpen } = useSidebarRight()

    return (
        <div
            aria-hidden={!open}
            className={cn(
                "sticky top-0 h-svh shrink-0 overflow-hidden transition-[width] duration-200 ease-linear",
                open ? "w-[22vw]" : "w-0 pointer-events-none"
            )}
        >
            <Sidebar
                collapsible="none"
                {...props}
                className="sticky top-0 h-svh w-[22vw] min-w-[22vw] border-l"
            >
                <div className="h-12 flex items-center justify-between px-4">
                    <div className="flex items-center gap-2">
                        <h2 className="text-base font-medium tracking-tighter">Ask AI</h2>
                        <BotCircle className="size-4" />
                    </div>
                    <div>
                        <Button
                            variant="ghost"
                            size="icon"
                        >
                            <MessagePlusIcon />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                        >
                            <History />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Close AI sidebar"
                            onClick={() => setOpen(false)}
                        >
                            <X />
                        </Button>
                    </div>
                </div>
                <SidebarContent>
                    <MessageScrollerProvider autoScroll>
                        <MessageScroller className="my-2">
                            <MessageScrollerViewport>
                                <MessageScrollerContent>
                                    {chatMessages.map((message, index) => (
                                        <MessageChat
                                            key={message.id}
                                            {...message}
                                            scrollAnchor={
                                                index === chatMessages.length - 1
                                            }
                                        />
                                    ))}
                                </MessageScrollerContent>
                            </MessageScrollerViewport>
                            <MessageScrollerButton />
                        </MessageScroller>
                    </MessageScrollerProvider>
                    <div className="px-2 pb-4">
                        <form >
                            <InputGroup className="bg-background rounded-3xl">
                                <InputGroupTextarea
                                    // onChange={(event) => setText(event.target.value)}
                                    placeholder="Ask the agent to change your code..."
                                    className="p-3"
                                />
                                <InputGroupAddon align="block-end">
                                    <InputGroupButton
                                        size="icon-sm"
                                        variant="outline"
                                        className="rounded-full"
                                        aria-label="Attach files"
                                    // onClick={() => inputRef.current?.click()}
                                    >
                                        <Plus />
                                    </InputGroupButton>
                                    <InputGroupButton
                                        type="submit"
                                        size="icon-sm"
                                        variant="default"
                                        className="ml-auto rounded-full"
                                        // disabled={!canSend}
                                        aria-label="Send"
                                    >
                                        <ArrowUp />
                                    </InputGroupButton>
                                </InputGroupAddon>
                            </InputGroup>
                        </form>
                    </div>
                </SidebarContent>
            </Sidebar>
        </div>
    )
}
