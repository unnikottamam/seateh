import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import EventShareButtons from '@/components/EventShareButtons';
import EventCard from '@/components/EventCard';
import EventsEmptyState from '@/components/EventsEmptyState';
import { formatDate, formatTime } from '@/lib/eventUtils';

import { type Metadata } from 'next';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';

interface PageParams {
    orgSlug: string
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
    const { orgSlug } = params;
    const org = await prisma.user.findFirst({
        where: { slug: orgSlug, role: 'ORGANIZATION' },
    });
    if (!org || !org.slug) return { title: 'Organization Not Found | SeatEh' };
    return {
        title: `${org.name} — Events & Tickets | SeatEh`,
        description: `Browse upcoming events from ${org.name} and book your seats online.`,
        keywords: [org.name || '', 'events', 'tickets', 'book online', 'live shows'],
        openGraph: {
            title: `${org.name} | SeatEh`,
            description: `Find and book tickets for ${org.name} events.`,
            type: 'website',
        },
    };
}

async function getOrgData(orgSlug: string) {
    const org = await prisma.user.findFirst({
        where: { slug: orgSlug, role: 'ORGANIZATION' },
        select: { id: true, name: true, slug: true },
    });
    if (!org) return { org: null, events: [] };
    const events = await prisma.event.findMany({
        where: { organizationId: org.id, status: 'PUBLISHED', startDate: { gte: new Date() } },
        include: { location: true },
        orderBy: { startDate: 'asc' },
    });
    return { org, events };
}

export default async function OrgEventsPage({ params }: { params: PageParams }) {
    const { orgSlug } = params;
    const { org, events } = await getOrgData(orgSlug);
    if (!org) notFound();

    const upcomingEvents = events.filter(e => new Date(e.startDate) >= new Date());
    const pastEvents = events.filter(e => new Date(e.startDate) < new Date());
    const baseUrl = `/events/${orgSlug}`;

    return (
        <div className="min-h-screen bg-[#080808] text-white">
            <header className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/60 via-black to-black" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.15)_0%,_transparent_60%)]" />
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
                <div className="relative max-w-6xl mx-auto px-6 py-10 sm:py-14">
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                        <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <span className="text-neutral-700">/</span>
                        <Link href="/events" className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full hover:bg-emerald-500/15 transition-colors">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">All Events</span>
                        </Link>
                        <span className="text-neutral-700">/</span>
                        <span className="text-white text-xs font-semibold">{org.name}</span>
                    </div>
                    <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-white mb-4 leading-[0.9]">{org.name}</h1>
                    <p className="text-gray-400 text-lg max-w-xl mt-4 leading-relaxed">
                        Browse upcoming events and secure your seats before they sell out.
                    </p>
                    <div className="mt-6">
                        <EventShareButtons
                            url={`${process.env.NEXT_PUBLIC_APP_URL ?? ''}/events/${org.slug}`}
                            title={`${org.name} — Events & Tickets`}
                            type="page"
                        />
                    </div>
                    <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-2">
                            <Ticket size={14} className="text-emerald-500" />
                            {upcomingEvents.length} upcoming event{upcomingEvents.length !== 1 ? 's' : ''}
                        </span>
                    </div>
                </div>
            </header>

            <main className="px-6 py-10 lg:py-16">
                <div className="max-w-6xl mx-auto">
                    {upcomingEvents.length > 0 ? (
                        <section aria-label="Upcoming Events">
                            <div className="flex items-center gap-4 mb-3">
                                <h2 className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">Upcoming</h2>
                                <div className="flex-1 h-px bg-neutral-800" />
                            </div>
                            <div className="flex flex-col gap-4">
                                {upcomingEvents.map((event) => (
                                    <EventCard
                                        key={event.id}
                                        href={`${baseUrl}/${event.slug}`}
                                        event={event}
                                        dateFormat="long"
                                        ariaLabel={`View tickets for ${event.name}`}
                                    />
                                ))}
                            </div>
                        </section>
                    ) : (
                        <EventsEmptyState />
                    )}

                    {pastEvents.length > 0 && (
                        <section aria-label="Past Events">
                            <div className="flex items-center gap-4 mb-5">
                                <h2 className="text-xs font-black uppercase tracking-[0.3em] text-gray-600">Past Events</h2>
                                <div className="flex-1 h-px bg-neutral-900" />
                            </div>
                            <div className="flex flex-col gap-3">
                                {pastEvents.map(event => (
                                    <article key={event.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-5 rounded-2xl bg-neutral-950 border border-neutral-900 opacity-50">
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-base font-bold text-gray-500 truncate line-through decoration-neutral-700">{event.name}</h3>
                                            <span className="text-xs text-gray-600 flex items-center gap-1.5 mt-1">
                                                <Calendar size={11} /> {formatDate(event.startDate, event.timezone)}
                                                {event.location?.name && <><MapPin size={11} className="ml-2" />{event.location.name}</>}
                                            </span>
                                        </div>
                                        <span className="px-3 py-1 rounded-full bg-neutral-900 border border-neutral-800 text-[10px] font-black uppercase tracking-wider text-gray-600">Ended</span>
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            <Footer />

        </div>
    );
}
