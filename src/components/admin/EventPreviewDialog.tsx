"use client"

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Calendar, MapPin, Globe, Ticket, LayoutGrid, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { normaliseTicketConfig } from "@/components/admin/EventTicketTypesEditor";

interface Section {
    name: string
    price: number
    color: string
}

interface Seat {
    row: number
    col: number
    type: string
    level: string
    status: string
}

interface EventPreviewDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    event: {
        id: string
        name: string
        slug: string
        eventType?: string
        startDate: string
        endDate: string
        timezone: string
        image?: string | null
        description?: string | null
        locationId?: string
        locationName?: string
        status: string
        isFree?: boolean
        ticketTypes?: unknown
    } | null
    locations: {
        id: string
        name: string
        address?: string
        seatingMap?: Seat[]
        sections?: Section[]
        status?: string
    }[]
}

function formatDate(dateStr: string, timezone: string) {
    try {
        return new Intl.DateTimeFormat('en-US', {
            weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
            timeZone: timezone
        }).format(new Date(dateStr));
    } catch {
        return new Date(dateStr).toLocaleDateString();
    }
}

function formatTime(dateStr: string, timezone: string) {
    try {
        return new Intl.DateTimeFormat('en-US', {
            hour: '2-digit', minute: '2-digit', timeZone: timezone
        }).format(new Date(dateStr));
    } catch {
        return '';
    }
}

export default function EventPreviewDialog({ open, onOpenChange, event, locations }: EventPreviewDialogProps) {
    if (!event) return null;

    const location = locations.find(l => l.id === event.locationId) as any;
    const seatingMap = (location?.seatingMap || []) as Seat[];
    const sections = (location?.sections || []) as Section[];
    const isSeated = event.eventType !== 'TICKET_ONLY';
    const levels = Array.from(new Set(seatingMap.map(s => s.level))).filter(Boolean);

    // Parse ticket config for TICKET_ONLY events
    const ticketConfig = isSeated ? null : normaliseTicketConfig(event.ticketTypes);
    const ticketTypes = ticketConfig?.ticketTypes || [];
    const categories = ticketConfig?.categories || [];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                onOpenChange={onOpenChange}
                className={`border-neutral-800 bg-neutral-950 p-0 overflow-hidden max-h-[92vh] flex flex-col ${isSeated ? 'sm:max-w-5xl' : 'sm:max-w-2xl'}`}
            >
                {/* Preview banner */}
                <div className="bg-blue-500/10 border-b border-blue-500/20 px-6 py-2 flex items-center gap-3 shrink-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Preview Mode — Public View</span>
                    {event.status === 'PUBLISHED' && (
                        <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border bg-emerald-500/10 border-emerald-500/20 text-emerald-400">
                            <Globe size={9} /> Published
                        </span>
                    )}
                </div>

                <div className="overflow-y-auto flex-1">
                    {/* Event image */}
                    {event.image && (
                        <div className="relative w-full h-52 bg-neutral-900 shrink-0">
                            <Image src={event.image} alt={event.name} fill className="object-cover opacity-80" />
                            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-transparent to-transparent" />
                        </div>
                    )}

                    <div className="p-6 space-y-6">
                        {/* Header */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                                    isSeated
                                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                        : 'bg-violet-500/10 border-violet-500/20 text-violet-400'
                                }`}>
                                    {isSeated ? <LayoutGrid size={9} /> : <Ticket size={9} />}
                                    {isSeated ? 'Seat Selection' : 'Tickets Only'}
                                </span>
                                {event.isFree && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-400">
                                        Free Event
                                    </span>
                                )}
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">{event.name}</h1>
                        </div>

                        {/* Meta info */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex items-start gap-3 bg-neutral-900/50 border border-neutral-800 rounded-xl p-3">
                                <Calendar size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-0.5">Date</p>
                                    <p className="text-sm font-bold text-white">{formatDate(event.startDate, event.timezone)}</p>
                                    <p className="text-xs text-gray-400">{formatTime(event.startDate, event.timezone)}</p>
                                </div>
                            </div>
                            {location && (
                                <div className="flex items-start gap-3 bg-neutral-900/50 border border-neutral-800 rounded-xl p-3">
                                    <MapPin size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-0.5">Venue</p>
                                        <p className="text-sm font-bold text-white">{location.name}</p>
                                        {location.address && <p className="text-xs text-gray-400">{location.address}</p>}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        {event.description && (
                            <div className="space-y-2">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">About This Event</p>
                                <div
                                    className="text-sm text-gray-300 leading-relaxed bg-neutral-900/30 rounded-xl p-4 border border-neutral-800 prose prose-invert prose-sm max-w-none"
                                    dangerouslySetInnerHTML={{ __html: event.description }}
                                />
                            </div>
                        )}

                        {/* ── TICKET_ONLY: show ticket types ── */}
                        {!isSeated && (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <Ticket size={13} className="text-violet-400" />
                                    <p className="text-[10px] font-black uppercase tracking-widest text-violet-400">Ticket Types</p>
                                </div>

                                {ticketTypes.length === 0 ? (
                                    <p className="text-xs text-gray-600 italic">No ticket types configured.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {ticketTypes.map((tt, i) => (
                                            <div key={i} className="rounded-2xl border border-neutral-800 bg-neutral-900/50 overflow-hidden">
                                                {/* Type header */}
                                                <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-neutral-800/60">
                                                    <div>
                                                        <p className="font-black text-white text-base">{tt.name}</p>
                                                        {tt.description && (
                                                            <p className="text-xs text-gray-500 mt-0.5">{tt.description}</p>
                                                        )}
                                                    </div>
                                                    <span className="text-xs text-gray-600 font-bold shrink-0 mt-1">
                                                        Max {tt.maxTickets}
                                                    </span>
                                                </div>

                                                {/* Categories with prices */}
                                                {categories.length > 0 ? (
                                                    <div className="divide-y divide-neutral-800/50">
                                                        {categories
                                                            .filter(cat => !(tt.disabledCategories || []).includes(cat.label))
                                                            .map((cat, ci) => {
                                                                const price = tt.prices[cat.label] ?? 0;
                                                                const isLap = !cat.requiresSeat;
                                                                return (
                                                                    <div key={ci} className="flex items-center justify-between px-4 py-2.5">
                                                                        <div className="flex items-center gap-2 min-w-0">
                                                                            <Tag size={11} className={isLap ? 'text-amber-400' : 'text-gray-500'} />
                                                                            <div>
                                                                                <span className={`text-sm font-bold ${isLap ? 'text-amber-300' : 'text-gray-200'}`}>
                                                                                    {cat.label}
                                                                                </span>
                                                                                {cat.ageHint && (
                                                                                    <span className="text-xs text-gray-600 ml-2">{cat.ageHint}</span>
                                                                                )}
                                                                                {isLap && (
                                                                                    <span className="ml-2 text-[9px] font-black uppercase tracking-widest text-amber-400">Lap</span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <span className="text-sm font-black text-emerald-400 shrink-0">
                                                                            {event.isFree || isLap || price === 0 ? 'Free' : `$${price}`}
                                                                        </span>
                                                                    </div>
                                                                );
                                                            })}
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-between px-4 py-2.5">
                                                        <span className="text-sm text-gray-400">Price per ticket</span>
                                                        <span className="text-sm font-black text-emerald-400">
                                                            {event.isFree || (tt.basePrice ?? 0) === 0 ? 'Free' : `$${tt.basePrice}`}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ── SEAT_SELECTION: seating map ── */}
                        {isSeated && seatingMap.length > 0 && levels.length > 0 && (
                            <div className="space-y-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Seating Map</p>
                                {levels.map(level => {
                                    const levelSeats = seatingMap.filter(s => s.level === level);
                                    const maxRow = Math.max(...levelSeats.map(s => s.row));
                                    const maxCol = Math.max(...levelSeats.map(s => s.col));
                                    const cellSize = Math.max(6, Math.min(14, Math.floor(560 / maxCol)));
                                    return (
                                        <div key={level} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-5 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-black text-emerald-400 uppercase tracking-wider">{level}</span>
                                                <span className="text-xs text-gray-500">{levelSeats.length} seats · {maxRow} rows × {maxCol} cols</span>
                                            </div>
                                            {/* Seat grid */}
                                            <div className="overflow-x-auto">
                                                <div
                                                    className="grid gap-[2px] mx-auto w-fit"
                                                    style={{ gridTemplateColumns: `repeat(${maxCol}, ${cellSize}px)` }}
                                                >
                                                    {Array.from({ length: maxRow }, (_, rIdx) =>
                                                        Array.from({ length: maxCol }, (_, cIdx) => {
                                                            const seat = levelSeats.find(s => s.row === rIdx + 1 && s.col === cIdx + 1);
                                                            const sec = seat ? sections.find(s => s.name === seat.type) : null;
                                                            return (
                                                                <div
                                                                    key={`${rIdx}-${cIdx}`}
                                                                    className="rounded-[2px]"
                                                                    style={{
                                                                        width: cellSize,
                                                                        height: cellSize,
                                                                        backgroundColor: sec ? sec.color : 'transparent',
                                                                        opacity: seat ? 0.85 : 0,
                                                                    }}
                                                                />
                                                            );
                                                        })
                                                    ).flat()}
                                                </div>
                                            </div>
                                            {/* Legend */}
                                            <div className="flex flex-wrap gap-3">
                                                {sections.filter(sec => levelSeats.some(s => s.type === sec.name)).map(sec => (
                                                    <span key={sec.name} className="flex items-center gap-1.5 text-xs text-gray-400">
                                                        <span className="w-3 h-3 rounded-[2px] shrink-0" style={{ backgroundColor: sec.color }} />
                                                        {sec.name} — ${sec.price}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {isSeated && seatingMap.length === 0 && (
                            <div className="bg-neutral-900/30 border border-neutral-800 rounded-2xl p-5 text-center">
                                <LayoutGrid size={24} className="text-gray-600 mx-auto mb-2" />
                                <p className="text-sm text-gray-500">Seating map not configured yet.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t border-neutral-800 p-4 flex justify-end shrink-0">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-gray-400 hover:text-white">
                        Close Preview
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
