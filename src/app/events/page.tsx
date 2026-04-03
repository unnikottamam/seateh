import prisma from '@/lib/prisma';
import Link from 'next/link';
import { Ticket } from 'lucide-react';
import Footer from '@/components/Footer';
import PublicHeader from '@/components/PublicHeader';
import EventCard from '@/components/EventCard';
import EventsEmptyState from '@/components/EventsEmptyState';
import { AnimateIn, StaggerIn, StaggerItem, fadeUpVariants, slideLeftVariants } from '@/components/ui/AnimateIn';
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
        <div className="min-h-screen bg-pub-bg text-pub-hi">
            <PublicHeader />

            {/* Page header */}
            <header className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/60 via-pub-bg to-pub-bg" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.15)_0%,_transparent_60%)]" />
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
                <div className="relative max-w-6xl mx-auto px-6 py-10 sm:py-14">
                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex items-center gap-2 mb-4">
                            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">All Events</span>
                            </div>
                        </div>
                        <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-pub-hi mb-4 leading-[0.9]">
                            All Events
                        </h1>
                        <div className="mt-4 flex items-center gap-2 text-sm text-pub-sub">
                            <Ticket size={14} className="text-emerald-500" />
                            <span>{events.length} upcoming event{events.length !== 1 ? 's' : ''}</span>
                        </div>
                    </AnimateIn>
                </div>
            </header>

            <main className="px-6 py-10 lg:py-16">
                <div className="max-w-6xl mx-auto">
                {events.length > 0 ? (
                    <StaggerIn className="flex flex-col gap-4" stagger={0.06} delayStart={0.05}>
                        {events.map((event) => {
                            const orgSlug = event.organization?.slug;
                            if (!orgSlug) return null;
                            return (
                                <StaggerItem key={event.id}>
                                    <EventCard
                                        href={`/events/${orgSlug}/${event.slug}`}
                                        event={event}
                                        orgName={event.organization?.name ?? undefined}
                                        dateFormat="short"
                                    />
                                </StaggerItem>
                            );
                        })}
                    </StaggerIn>
                ) : (
                    <AnimateIn variants={fadeUpVariants}>
                        <EventsEmptyState
                            title="No Upcoming Events"
                            description="Check back soon — new events are added regularly."
                        />
                    </AnimateIn>
                )}
                </div>
            </main>

            <Footer />
        </div>
    );
}
