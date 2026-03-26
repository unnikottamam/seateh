"use client"

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Calendar, MapPin, Globe, Clock, Ticket, LayoutGrid, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";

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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl border-neutral-800 bg-neutral-950 p-0 overflow-hidden max-h-[90vh] flex flex-col">
                {/* Preview banner */}
                <div className="bg-blue-500/10 border-b border-blue-500/20 px-6 py-2 flex items-center gap-3 shrink-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Preview Mode — Public View</span>
                    <span className={`ml-auto inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        event.status === 'PUBLISHED'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : 'bg-neutral-800/60 border-neutral-700/40 text-gray-500'
                    }`}>
                        {event.status === 'PUBLISHED' ? <Globe size={9} /> : <Clock size={9} />}
                        {event.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                    </span>
                    <button onClick={() => onOpenChange(false)} className="text-gray-500 hover:text-white transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="overflow-y-auto flex-1">
                    {/* Event image */}
                    {event.image && (
                        <div className="relative w-full h-48 bg-neutral-900">
                            <Image src={event.image} alt={event.name} fill className="object-cover opacity-80" />
                            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-transparent to-transparent" />
                        </div>
                    )}

                    <div className="p-6 space-y-6">
                        {/* Header */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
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
                            <h1 className="text-3xl font-black tracking-tight text-white">{event.name}</h1>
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
                                <div className="text-sm text-gray-300 leading-relaxed bg-neutral-900/30 rounded-xl p-4 border border-neutral-800">
                                    {event.description.replace(/<[^>]*>/g, '').substring(0, 300)}{event.description.length > 300 ? '...' : ''}
                                </div>
                            </div>
                        )}

                        {/* Seating map preview */}
                        {isSeated && seatingMap.length > 0 && levels.length > 0 && (
                            <div className="space-y-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Seating Map</p>
                                {levels.map(level => {
                                    const levelSeats = seatingMap.filter(s => s.level === level);
                                    const maxRow = Math.max(...levelSeats.map(s => s.row));
                                    const maxCol = Math.max(...levelSeats.map(s => s.col));
                                    return (
                                        <div key={level} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-5 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-black text-emerald-400 uppercase tracking-wider">{level}</span>
                                                <span className="text-xs text-gray-500">{levelSeats.length} seats</span>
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

                        {!isSeated && (
                            <div className="bg-violet-500/5 border border-violet-500/20 rounded-2xl p-5 text-center">
                                <Ticket size={24} className="text-violet-400 mx-auto mb-2" />
                                <p className="text-sm font-bold text-gray-300">Ticket-Only Event</p>
                                <p className="text-xs text-gray-500 mt-1">Attendees select ticket quantities — no seat map.</p>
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
