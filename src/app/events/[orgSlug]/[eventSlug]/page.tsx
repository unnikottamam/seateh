import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import SeatingMap from '@/components/SeatingMap';
import { Calendar, MapPin, Ticket, ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { type Metadata } from 'next';

export const dynamic = 'force-dynamic';

interface PageParams {
    orgSlug: string
    eventSlug: string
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

    return {
        title: `${event.name} Tickets — ${event.organization.name} | SeatEh`,
        description: `Book your seats for ${event.name} on ${new Date(event.date).toLocaleDateString()}. Secure checkout and instant PDF tickets.`,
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

    const eventDate = new Date(event.date);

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
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-12 space-y-6">
                        <section className="space-y-4">
                            <h1 className="text-4xl sm:text-5xl font-black tracking-tighter leading-none">{event.name}</h1>
                            <div className="flex flex-wrap items-center gap-6 text-sm">
                                <div className="flex items-center gap-2 text-gray-400">
                                    <Calendar size={16} className="text-emerald-500" />
                                    <div className="flex flex-col">
                                        <span className="font-bold text-white">{eventDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                                        <span className="text-xs text-gray-500">{eventDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                </div>
                                {event.location && (
                                    <div className="flex items-center gap-2 text-gray-400">
                                        <MapPin size={16} className="text-emerald-500" />
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white">{event.location.name}</span>
                                            <span className="text-xs text-gray-500">Venue Capacity: {event.location.rows * event.location.cols} seats</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>

                        <div className="relative rounded-3xl overflow-hidden border border-neutral-800 bg-neutral-900/20 backdrop-blur-sm p-4 sm:p-8">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-20" />
                            <SeatingMap eventId={event.id} />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
