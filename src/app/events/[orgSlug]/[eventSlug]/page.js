import SeatingMap from '@/components/SeatingMap';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';

export async function generateMetadata({ params }) {
    const { orgSlug, eventSlug } = params;

    const org = await prisma.user.findFirst({
        where: { slug: orgSlug, role: 'ORGANIZATION' },
        select: { name: true },
    });
    const event = await prisma.event.findUnique({
        where: { slug: eventSlug },
        include: { location: true },
    });

    if (!event || !org) return { title: 'Event Not Found | SeatEh' };

    const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });

    return {
        title: `${event.name} — Book Tickets | ${org.name}`,
        description: `Secure your seats for ${event.name} on ${formattedDate}${event.location?.name ? ` at ${event.location.name}` : ''}. Presented by ${org.name}.`,
        openGraph: {
            title: `${event.name} | ${org.name}`,
            description: `Book tickets for ${event.name} — ${formattedDate}`,
            type: 'website',
        },
    };
}

export default async function OrgEventPage({ params }) {
    const { orgSlug, eventSlug } = params;
    const backUrl = `/events/${orgSlug}`;

    const [org, event] = await Promise.all([
        prisma.user.findFirst({
            where: { slug: orgSlug, role: 'ORGANIZATION' },
            select: { id: true, name: true, slug: true },
        }),
        prisma.event.findUnique({
            where: { slug: eventSlug },
            include: { location: true },
        }),
    ]);

    if (!org || !event) notFound();

    const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    });
    const formattedTime = new Date(event.date).toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit',
    });

    return (
        <div className="min-h-screen bg-black text-white">
            <header className="sticky top-0 z-50 px-6 py-4 border-b border-neutral-800 bg-black/80 backdrop-blur-xl flex items-center gap-4">
                <Link
                    href={backUrl}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm text-gray-400 hover:text-white hover:bg-neutral-800 transition-all"
                    aria-label={`Back to ${org.name} events`}
                >
                    <ArrowLeft size={16} />
                    <span className="hidden sm:inline">{org.name}</span>
                </Link>

                <div className="flex-1 min-w-0">
                    <h1 className="text-base sm:text-lg font-black text-white tracking-tight truncate">{event.name}</h1>
                    <p className="text-[11px] text-gray-500 font-medium">
                        {formattedDate} · {formattedTime}
                        {event.location?.name && ` · ${event.location.name}`}
                    </p>
                </div>
            </header>

            <SeatingMap eventId={event.id} />
        </div>
    );
}
