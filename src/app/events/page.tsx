import prisma from '@/lib/prisma';
import Link from 'next/link';
import { Calendar, MapPin, ArrowRight, Ticket, Users } from 'lucide-react';
import Footer from '@/components/Footer';
import { type Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'All Events | SeatEh',
    description: 'Browse all upcoming events and secure your seats.',
};

function formatDate(date: Date | string, timezone = 'America/Vancouver') {
    try {
        return new Intl.DateTimeFormat('en-US', {
            weekday: 'short', month: 'short', day: 'numeric',
            year: 'numeric', timeZone: timezone,
        }).format(new Date(date));
    } catch {
        return new Date(date).toLocaleDateString();
    }
}

function formatTime(date: Date | string, timezone = 'America/Vancouver') {
    try {
        return new Intl.DateTimeFormat('en-US', {
            hour: '2-digit', minute: '2-digit', timeZone: timezone,
        }).format(new Date(date));
    } catch {
        return new Date(date).toLocaleTimeString();
    }
}

function getDaysUntil(date: Date | string) {
    const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    if (days < 0) return null;
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `${days} days away`;
}

export default async function EventsPage() {
    const events = await prisma.event.findMany({
        where: { startDate: { gte: new Date() }, status: 'PUBLISHED' },
        include: {
            organization: { select: { name: true, slug: true } },
            location: { select: { name: true } },
        },
        orderBy: { startDate: 'asc' },
        take: 60,
    });

    return (
        <div className="min-h-screen bg-[#080808] text-white">
            {/* Header */}
            <header className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/60 via-black to-black" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.15)_0%,_transparent_60%)]" />
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
                <div className="relative max-w-6xl mx-auto px-6 py-20 sm:py-28">
                    <div className="flex items-center gap-3 mb-6">
                        <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <span className="text-neutral-700">/</span>
                        <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">Live Events</span>
                        </div>
                    </div>
                    <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-white mb-4 leading-[0.9]">
                        All Events
                    </h1>
                    <p className="text-gray-400 text-lg max-w-xl mt-4 leading-relaxed">
                        Browse upcoming events from all organizers and secure your seat.
                    </p>
                    <div className="mt-6 flex items-center gap-2 text-sm text-gray-500">
                        <Ticket size={14} className="text-emerald-500" />
                        <span>{events.length} upcoming event{events.length !== 1 ? 's' : ''}</span>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 pb-24 pt-4">
                {events.length > 0 ? (
                    <div className="flex flex-col gap-4">
                        {events.map((event) => {
                            const daysUntil = getDaysUntil(event.startDate);
                            const orgSlug = event.organization?.slug;
                            const orgName = event.organization?.name;
                            if (!orgSlug) return null;
                            return (
                                <Link key={event.id} href={`/events/${orgSlug}/${event.slug}`} className="group block">
                                    <article className="relative flex flex-col sm:flex-row items-stretch bg-neutral-900/40 border border-neutral-800 rounded-2xl overflow-hidden transition-all duration-300 hover:border-emerald-500/40 hover:bg-neutral-900/70 hover:shadow-[0_0_40px_-10px_rgba(16,185,129,0.2)]">
                                        <div className="w-full sm:w-1.5 h-1.5 sm:h-auto bg-gradient-to-b from-emerald-400 to-teal-600 shrink-0" />
                                        {/* Date block */}
                                        <div className="flex sm:flex-col items-center justify-center gap-2 sm:gap-0 px-6 py-4 sm:py-6 sm:w-32 shrink-0 border-b sm:border-b-0 sm:border-r border-neutral-800/60">
                                            <span className="text-3xl sm:text-4xl font-black text-white tabular-nums leading-none">
                                                {new Date(event.startDate).getDate()}
                                            </span>
                                            <div className="sm:text-center">
                                                <div className="text-[10px] font-black uppercase tracking-widest text-emerald-500">
                                                    {new Date(event.startDate).toLocaleString('en-US', { month: 'short' })}
                                                </div>
                                                <div className="text-[10px] font-bold text-gray-500">
                                                    {new Date(event.startDate).getFullYear()}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Info */}
                                        <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-4 p-6">
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight group-hover:text-emerald-300 transition-colors truncate">
                                                    {event.name}
                                                </h3>
                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5">
                                                    <span className="flex items-center gap-1.5 text-xs text-gray-400">
                                                        <Calendar size={12} className="text-gray-500 shrink-0" />
                                                        {formatDate(event.startDate, event.timezone)} · {formatTime(event.startDate, event.timezone)}
                                                    </span>
                                                    {event.location?.name && (
                                                        <span className="flex items-center gap-1.5 text-xs text-gray-400">
                                                            <MapPin size={12} className="text-gray-500 shrink-0" />
                                                            {event.location.name}
                                                        </span>
                                                    )}
                                                </div>
                                                {orgName && (
                                                    <div className="flex items-center gap-1.5 mt-2">
                                                        <Users size={11} className="text-gray-600 shrink-0" />
                                                        <span className="text-xs text-gray-500 font-medium">{orgName}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                {daysUntil && (
                                                    <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                                                        {daysUntil}
                                                    </span>
                                                )}
                                                <span className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase tracking-widest group-hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20">
                                                    Get Tickets <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                                                </span>
                                            </div>
                                        </div>
                                    </article>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <section className="py-24 text-center">
                        <div className="inline-flex flex-col items-center gap-4 p-12 rounded-3xl bg-neutral-900/30 border border-neutral-800">
                            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                                <Ticket size={28} className="text-emerald-500" />
                            </div>
                            <h2 className="text-2xl font-black text-white">No Upcoming Events</h2>
                            <p className="text-gray-500 text-sm max-w-xs">Check back soon — new events are added regularly.</p>
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
}
