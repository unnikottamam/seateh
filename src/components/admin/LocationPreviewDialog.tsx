"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Globe, LayoutGrid, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Seat {
    row: number
    col: number
    type: string
    level: string
    status: string
}

interface Section {
    name: string
    price: number
    color: string
}

interface LocationPreviewDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    location: {
        id: string
        name: string
        address: string
        city?: string | null
        province?: string | null
        postCode?: string | null
        eventName?: string
        rows: number
        cols: number
        seatingMap?: Seat[]
        sections?: Section[]
        status: string
    } | null
}

export default function LocationPreviewDialog({ open, onOpenChange, location }: LocationPreviewDialogProps) {
    if (!location) return null;

    const seatingMap = (location.seatingMap || []) as Seat[];
    const sections = (location.sections || []) as Section[];
    const isSeated = seatingMap.length > 0;
    const levels = Array.from(new Set(seatingMap.map(s => s.level))).filter(Boolean);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl border-neutral-800 bg-neutral-950 p-0 overflow-hidden" onOpenChange={onOpenChange}>
                {/* Preview badge */}
                <div className="bg-blue-500/10 border-b border-blue-500/20 px-6 py-2 flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Preview Mode</span>
                    {location.status === 'PUBLISHED' && (
                        <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border bg-emerald-500/10 border-emerald-500/20 text-emerald-400">
                            <Globe size={9} /> Published
                        </span>
                    )}
                </div>

                <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                {isSeated ? <LayoutGrid size={20} className="text-emerald-400" /> : <Ticket size={20} className="text-violet-400" />}
                            </div>
                            <div>
                                <DialogTitle className="text-2xl font-black tracking-tight text-white">{location.name}</DialogTitle>
                                {location.eventName && <p className="text-xs text-emerald-400 font-bold mt-0.5">{location.eventName}</p>}
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Address */}
                    <div className="flex items-start gap-2 text-sm text-gray-400">
                        <MapPin size={14} className="text-gray-500 mt-0.5 shrink-0" />
                        <span>{location.address}{location.city ? `, ${location.city}` : ''}{location.province ? `, ${location.province}` : ''}{location.postCode ? ` ${location.postCode}` : ''}</span>
                    </div>

                    {/* Venue type */}
                    <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                            isSeated
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                : 'bg-violet-500/10 border-violet-500/20 text-violet-400'
                        }`}>
                            {isSeated ? <LayoutGrid size={10} /> : <Ticket size={10} />}
                            {isSeated ? 'Seat Selection' : 'Tickets Only'}
                        </span>
                        {isSeated && <span className="text-xs text-gray-500">{seatingMap.length} seats configured</span>}
                    </div>

                    {/* Seating map preview */}
                    {isSeated && levels.length > 0 && (
                        <div className="space-y-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Seating Layout Preview</p>
                            {levels.map(level => {
                                const levelSeats = seatingMap.filter(s => s.level === level);
                                const maxRow = Math.max(...levelSeats.map(s => s.row));
                                const maxCol = Math.max(...levelSeats.map(s => s.col));
                                return (
                                    <div key={level} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-5 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-black text-emerald-400 uppercase tracking-wider">{level}</span>
                                            <span className="text-xs text-gray-500">{levelSeats.length} seats · {maxRow} rows × {maxCol} cols</span>
                                        </div>
                                        <div
                                            className="grid gap-0.5 w-fit mx-auto"
                                            style={{ gridTemplateColumns: `repeat(${maxCol}, minmax(0, 1fr))` }}
                                        >
                                            {Array.from({ length: maxRow }, (_, rIdx) =>
                                                Array.from({ length: maxCol }, (_, cIdx) => {
                                                    const seat = levelSeats.find(s => s.row === rIdx + 1 && s.col === cIdx + 1);
                                                    const sec = seat ? sections.find(s => s.name === seat.type) : null;
                                                    return (
                                                        <div
                                                            key={`${rIdx}-${cIdx}`}
                                                            className="w-3 h-3 rounded-[2px]"
                                                            style={{
                                                                backgroundColor: sec ? sec.color : 'transparent',
                                                                opacity: seat ? 0.9 : 0,
                                                            }}
                                                        />
                                                    );
                                                })
                                            ).flat()}
                                        </div>
                                        {/* Legend */}
                                        <div className="flex flex-wrap gap-3">
                                            {sections.filter(sec => levelSeats.some(s => s.type === sec.name)).map(sec => (
                                                <span key={sec.name} className="flex items-center gap-1.5 text-xs text-gray-400">
                                                    <span className="w-3 h-3 rounded-[2px] shrink-0" style={{ backgroundColor: sec.color }} />
                                                    {sec.name}
                                                    <span className="text-gray-600">${sec.price}</span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                </div>

                <div className="border-t border-neutral-800 p-4 flex justify-end">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-gray-400 hover:text-white">
                        Close
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
