"use client"

import { useState } from "react"
import { Ticket } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import TicketOnlyReserve, { type TicketTypeConfig } from "@/components/TicketOnlyReserve"
import { Button } from "@/components/ui/button"

interface Props {
    eventId: string
    eventName: string
    isFree: boolean
    hasGateway: boolean
    ticketTypes: TicketTypeConfig[]
    soldCounts: Record<string, number>
    orgSlug: string
    eventSlug: string
}

export default function TicketOnlyMobileSheet(props: Props) {
    const [open, setOpen] = useState(false)

    return (
        <>
            {/* Sticky bar row */}
            <div className="flex flex-col shrink-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Tickets</span>
                <span className="text-sm font-black text-white leading-tight">
                    {props.ticketTypes.length} type{props.ticketTypes.length !== 1 ? "s" : ""} available
                </span>
            </div>
            <Button
                onClick={() => setOpen(true)}
                className="flex-1 p-0 h-auto overflow-hidden rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-lg shadow-emerald-600/20 border-none group"
            >
                <span className="flex items-center justify-center gap-2.5 h-12 w-full">
                    <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white text-emerald-600 group-hover:scale-110 transition-transform shadow-md">
                        <Ticket size={13} className="text-emerald-600" />
                    </span>
                    <span className="text-sm font-black uppercase tracking-widest italic">Select Tickets</span>
                </span>
            </Button>

            {/* Modal — matches standard dialog styling */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent onOpenChange={setOpen} className="max-w-lg p-0 border-neutral-800 bg-neutral-950">

                    <DialogHeader className="p-6 pb-0 pr-12">
                        <DialogTitle className="text-xl font-black text-white flex items-center gap-2">
                            <Ticket size={18} className="text-emerald-400" />
                            Select Tickets
                        </DialogTitle>
                    </DialogHeader>

                    <div className="px-6 pt-5 pb-6 overflow-y-auto max-h-[70vh] scrollbar-thin space-y-4">
                        {/* Ticket Types & Pricing header */}
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Ticket Types & Pricing</span>
                            <div className="flex-1 h-px bg-white/5" />
                        </div>

                        <TicketOnlyReserve {...props} compact />
                    </div>

                </DialogContent>
            </Dialog>
        </>
    )
}
