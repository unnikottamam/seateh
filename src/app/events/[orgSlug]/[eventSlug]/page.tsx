import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import SeatingMap from '@/components/SeatingMap';
import TicketTypesPricing from '@/components/TicketTypesPricing';
import { Calendar, MapPin, Ticket, ShieldCheck, ArrowLeft, Clock } from 'lucide-react';
import Link from 'next/link';
import { type Metadata } from 'next';
import Image from 'next/image';

export const dynamic = 'force-dynamic';

interface PageParams {
    orgSlug: string
    eventSlug: string
}

function formatDate(date: Date, timezone: string) {
    return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: timezone
    }).format(date);
}

function formatTime(date: Date, timezone: string) {
    return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timezone
    }).format(date);
}

function getOptimizedCloudinaryUrl(url: string) {
    if (!url || !url.includes('cloudinary.com')) return url;
    // Insert transformations after /upload/ to optimize format, quality, and width
    return url.replace('/upload/', '/upload/f_auto,q_auto,w_1200,c_limit/');
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
    const { orgSlug, eventSlug } = params;
    const event = await prisma.event.findFirst({
        where: { slug: eventSlug },
        include: { organization: true },
    });

    if (!event || event.organization?.slug !== orgSlug) {
        return { title: 'Event Not Found | SeatEh' };
    }

    const eventDateStr = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: event.timezone
    }).format(new Date(event.startDate));

    return {
        title: `${event.name} Tickets — ${event.organization.name} | SeatEh`,
        description: `Book your seats for ${event.name} on ${eventDateStr}. Secure checkout and instant PDF tickets.`,
        openGraph: {
            title: event.name,
            description: `Join us for ${event.name}. Secure your tickets raw!`,
            type: 'website',
        },
    };
}

async function getEventData(orgSlug: string, eventSlug: string) {
    const event = await prisma.event.findFirst({
        where: { slug: eventSlug },
        include: {
            organization: true,
            location: true,
        },
    });

    if (!event || event.organization?.slug !== orgSlug) return null;
    return event;
}

export default async function EventPage({ params }: { params: PageParams }) {
    const { orgSlug, eventSlug } = params;
    const event = await getEventData(orgSlug, eventSlug);

    if (!event) notFound();

    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const timezone = event.timezone;
    const sections = (event.location?.sections as any[]) || [];

    const isSameDay = startDate.toDateString() === endDate.toDateString();

    return (
        <div className="min-h-screen bg-[#060606] text-white">
            <header className="border-b border-white/5 bg-black/40 backdrop-blur-md">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href={`/events/${orgSlug}`} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors group">
                        <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                        <span className="text-xs font-bold uppercase tracking-widest">{event.organization?.name || 'Organization'}</span>
                    </Link>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex flex-col gap-12">
                    {/* Event Poster */}
                    {event.image && (
                        <div className="relative w-full aspect-[21/9] sm:aspect-[3/1] rounded-3xl overflow-hidden border border-white/5 shadow-2xl bg-neutral-900 group">
                            <Image
                                src={getOptimizedCloudinaryUrl(event.image)}
                                alt={event.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                priority
                            />
                            {/* Gradient Overlay for depth */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />
                        </div>
                    )}

                    {/* Header Section: Info & Pricing */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start lg:items-end">
                        <section className="space-y-6 lg:col-span-2">
                            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter leading-none">{event.name}</h1>
                            <div className="flex flex-wrap items-center gap-6 text-sm">
                                <div className="flex items-center gap-3 text-gray-400">
                                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                                        <Calendar size={20} className="text-emerald-500" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-bold text-white leading-tight">
                                            {formatDate(startDate, timezone)}
                                            {!isSameDay && ` — ${formatDate(endDate, timezone)}`}
                                        </span>
                                        <span className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                                            <Clock size={12} className="inline" />
                                            {formatTime(startDate, timezone)} – {formatTime(endDate, timezone)}
                                            <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] uppercase tracking-wider font-bold">{timezone.split('/').pop()?.replace('_', ' ')}</span>
                                        </span>
                                    </div>
                                </div>
                                {event.location && (
                                    <div className="flex items-center gap-3 text-gray-400">
                                        <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                                            <MapPin size={20} className="text-emerald-500" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white leading-tight">{event.location.name}</span>
                                            <span className="text-xs text-gray-500">Venue Capacity: {event.location.rows * event.location.cols} seats</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>

                        <div className="w-full lg:col-span-1">
                            <TicketTypesPricing sections={sections} />
                        </div>
                    </div>

                    {/* Seating Map Section */}
                    <div className="relative rounded-3xl overflow-hidden border border-neutral-800 bg-neutral-900/20 backdrop-blur-sm">
                        <SeatingMap eventId={event.id} />
                    </div>
                </div>
            </main>
        </div>
    );
}
