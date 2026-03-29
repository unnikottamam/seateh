"use client"

import { useState, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { Ticket, Pencil, X, Lock } from "lucide-react"
import TicketOnlyReserve from "@/components/TicketOnlyReserve"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { EventTicketConfig } from "@/components/admin/EventTicketTypesEditor"

interface Props {
    eventId: string
    eventName: string
    isFree: boolean
    hasGateway: boolean
    ticketConfig: EventTicketConfig
    soldCounts: Record<string, number>
    orgSlug: string
    eventSlug: string
    salesClosed?: boolean
}

export default function TicketOnlyMobileSheet(props: Props) {
    const [open, setOpen] = useState(false)
    const [totalSelected, setTotalSelected] = useState(0)
    const [clientMounted, setClientMounted] = useState(false)

    useEffect(() => { setClientMounted(true) }, [])

    // Close on Escape
    useEffect(() => {
        if (!open) return
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
    }, [open])

    const typeCount = props.ticketConfig.ticketTypes?.length ?? 0
    const hasSelection = totalSelected > 0

    const handleTotalChange = useCallback((n: number) => setTotalSelected(n), [])

    if (props.salesClosed) {
        return (
            <div className="flex-1 flex items-center justify-center gap-2 h-12 rounded-xl border border-rose-500/20 bg-rose-500/[0.08]">
                <Lock size={14} className="text-rose-400" />
                <span className="text-sm font-black uppercase tracking-widest text-rose-400">Sales Closed</span>
            </div>
        )
    }

    return (
        <>
            {/* Sticky bar label */}
            <div className="flex flex-col shrink-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Tickets</span>
                <span className="text-sm font-black text-white leading-tight">
                    {hasSelection
                        ? `${totalSelected} selected`
                        : `${typeCount} type${typeCount !== 1 ? "s" : ""} available`}
                </span>
            </div>

            {/* Open button */}
            <Button
                onClick={() => setOpen(true)}
                className="flex-1 p-0 h-auto overflow-hidden rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-lg shadow-emerald-600/20 border-none group"
            >
                <span className="flex items-center justify-center gap-2.5 h-12 w-full">
                    <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white text-emerald-600 group-hover:scale-110 transition-transform shadow-md">
                        {hasSelection ? <Pencil size={12} className="text-emerald-600" /> : <Ticket size={13} className="text-emerald-600" />}
                    </span>
                    <span className="text-sm font-black uppercase tracking-widest italic">
                        {hasSelection ? "Edit Selection" : "Select Tickets"}
                    </span>
                </span>
            </Button>

            {/*
              * Always-mounted portal — keeps TicketOnlyReserve in the DOM so its
              * quantity state survives close/reopen cycles. Visibility is toggled via
              * display:none instead of unmounting.
              */}
            {clientMounted && createPortal(
                <div
                    className="fixed inset-0 z-[200] overflow-y-auto scrollbar-thin"
                    style={{ display: open ? undefined : 'none' }}
                >
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-neutral-950/85 backdrop-blur-xl"
                        onClick={() => setOpen(false)}
                    />
                    {/* Sheet panel */}
                    <div className="relative flex min-h-full items-center justify-center p-4 py-10">
                        <div className={cn(
                            "relative w-full max-w-lg rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-950 shadow-2xl",
                            "animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-200"
                        )}>
                            {/* Top accent line */}
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 rounded-t-2xl shadow-[0_4px_20px_rgba(16,185,129,0.25)]" />

                            {/* Header */}
                            <div className="p-6 pb-0 pr-14">
                                <h2 className="text-xl font-black text-white flex items-center gap-2">
                                    <Ticket size={18} className="text-emerald-400" />
                                    Select Tickets
                                </h2>
                            </div>

                            {/* Close button */}
                            <Button
                                variant="ghost"
                                className="absolute right-4 top-4 h-8 px-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white border border-neutral-700/50 shadow-md backdrop-blur-md transition-all active:scale-95 flex items-center justify-center z-10"
                                onClick={() => setOpen(false)}
                            >
                                <X size={14} className="mr-1.5" />
                                CLOSE
                            </Button>

                            {/* Content */}
                            <div className="px-6 pt-5 pb-6 overflow-y-auto max-h-[70vh] scrollbar-thin space-y-4">
                                <div className="flex items-center gap-3">
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Ticket Types & Pricing</span>
                                    <div className="flex-1 h-px bg-white/5" />
                                </div>
                                <TicketOnlyReserve {...props} compact onTotalChange={handleTotalChange} />
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    )
}
