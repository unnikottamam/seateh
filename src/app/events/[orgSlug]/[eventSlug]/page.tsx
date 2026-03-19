import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import SeatingMap from '@/components/SeatingMap';
import TicketTypesPricing from '@/components/TicketTypesPricing';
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
    const sections = (event.location?.sections as any[]) || [];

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
                    {/* Header Section: Info & Pricing */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start lg:items-end">
                        <section className="space-y-6">
                            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter leading-none">{event.name}</h1>
                            <div className="flex flex-wrap items-center gap-6 text-sm">
                                <div className="flex items-center gap-3 text-gray-400">
                                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                                        <Calendar size={20} className="text-emerald-500" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-bold text-white leading-tight">{eventDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                                        <span className="text-xs text-gray-500">{eventDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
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

                        <div className="w-full max-w-md lg:ml-auto">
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
