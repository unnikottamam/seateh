import prisma from '@/lib/prisma';
import Link from 'next/link';
import { Ticket } from 'lucide-react';
import Footer from '@/components/Footer';
import EventCard from '@/components/EventCard';
import EventsEmptyState from '@/components/EventsEmptyState';
import { type Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'All Events | SeatEh',
    description: 'Browse all upcoming events and secure your seats.',
};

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
                            const orgSlug = event.organization?.slug;
                            if (!orgSlug) return null;
                            return (
                                <EventCard
                                    key={event.id}
                                    href={`/events/${orgSlug}/${event.slug}`}
                                    event={event}
                                    orgName={event.organization?.name ?? undefined}
                                    dateFormat="short"
                                />
                            );
                        })}
                    </div>
                ) : (
                    <EventsEmptyState
                        title="No Upcoming Events"
                        description="Check back soon — new events are added regularly."
                    />
                )}
            </main>

            <Footer />
        </div>
    );
}
