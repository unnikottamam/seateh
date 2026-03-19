import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Calendar, MapPin, ArrowRight, Ticket, Globe } from 'lucide-react';
import { type Metadata } from 'next';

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
        where: { organizationId: org.id },
        include: { location: true },
        orderBy: { startDate: 'asc' },
    });
    return { org, events };
}

function formatDate(date: Date | string, timezone: string = 'America/Vancouver') {
    try {
        return new Intl.DateTimeFormat('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            timeZone: timezone 
        }).format(new Date(date));
    } catch (e) {
        return new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
}

function formatTime(date: Date | string, timezone: string = 'America/Vancouver') {
    try {
        return new Intl.DateTimeFormat('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            timeZone: timezone 
        }).format(new Date(date));
    } catch (e) {
        return new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
}
function getDaysUntil(date: Date | string) {
    const days = Math.ceil((new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    if (days < 0) return null;
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `${days} days away`;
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
                <div className="relative max-w-6xl mx-auto px-6 py-20 sm:py-28">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-2xl font-black text-emerald-400">
                            {(org.name || 'O').charAt(0)}
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">Official Events</span>
                        </div>
                    </div>
                    <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-white mb-4 leading-[0.9]">{org.name}</h1>
                    <p className="text-gray-400 text-lg max-w-xl mt-4 leading-relaxed">
                        Browse upcoming events and secure your seats before they sell out.
                    </p>
                    <div className="mt-6 flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-2">
                            <Ticket size={14} className="text-emerald-500" />
                            {upcomingEvents.length} upcoming event{upcomingEvents.length !== 1 ? 's' : ''}
                        </span>
                        <span className="flex items-center gap-2 font-mono text-xs text-gray-600">
                            <Globe size={12} /> /events/{org.slug}
                        </span>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 pb-24">
                {upcomingEvents.length > 0 ? (
                    <section aria-label="Upcoming Events" className="mb-20">
                        <div className="flex items-center gap-4 mb-8">
                            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">Upcoming</h2>
                            <div className="flex-1 h-px bg-neutral-800" />
                        </div>
                        <div className="flex flex-col gap-4">
                            {upcomingEvents.map((event) => {
                                const daysUntil = getDaysUntil(event.startDate);
                                return (
                                    <Link key={event.id} href={`${baseUrl}/${event.slug}`} className="group block" aria-label={`View tickets for ${event.name}`}>
                                        <article className="relative flex flex-col sm:flex-row items-stretch bg-neutral-900/40 border border-neutral-800 rounded-2xl overflow-hidden transition-all duration-300 hover:border-emerald-500/40 hover:bg-neutral-900/70 hover:shadow-[0_0_40px_-10px_rgba(16,185,129,0.2)]">
                                            <div className="w-full sm:w-1.5 h-1.5 sm:h-auto bg-gradient-to-b from-emerald-400 to-teal-600 shrink-0" />
                                            <div className="flex sm:flex-col items-center justify-center gap-2 sm:gap-0 px-6 py-4 sm:py-6 sm:w-32 shrink-0 border-b sm:border-b-0 sm:border-r border-neutral-800/60">
                                                <span className="text-3xl sm:text-4xl font-black text-white tabular-nums leading-none">{new Date(event.startDate).getDate()}</span>
                                                <div className="sm:text-center">
                                                    <div className="text-[10px] font-black uppercase tracking-widest text-emerald-500">{new Date(event.startDate).toLocaleString('en-US', { month: 'short' })}</div>
                                                    <div className="text-[10px] font-bold text-gray-500">{new Date(event.startDate).getFullYear()}</div>
                                                </div>
                                            </div>
                                            <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-4 p-6">
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight group-hover:text-emerald-300 transition-colors truncate">{event.name}</h3>
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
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
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0">
                                                    {daysUntil && (
                                                        <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider">{daysUntil}</span>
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
                    </section>
                ) : (
                    <section className="py-24 text-center">
                        <div className="inline-flex flex-col items-center gap-4 p-12 rounded-3xl bg-neutral-900/30 border border-neutral-800">
                            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                                <Ticket size={28} className="text-emerald-500" />
                            </div>
                            <h2 className="text-2xl font-black text-white">No Events Scheduled</h2>
                            <p className="text-gray-500 text-sm max-w-xs">Check back soon — new shows are added regularly.</p>
                        </div>
                    </section>
                )}

                {pastEvents.length > 0 && (
                    <section aria-label="Past Events">
                        <div className="flex items-center gap-4 mb-8">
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
            </main>

            <footer className="border-t border-neutral-900 py-10 text-center">
                <p className="text-[11px] text-gray-700 uppercase tracking-widest">
                    {org.name} · Powered by <span className="text-gray-500">SeatEh</span>
                </p>
            </footer>
        </div>
    );
}
