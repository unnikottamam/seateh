import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import SeatingMap from '@/components/SeatingMap';
import TicketTypesPricing from '@/components/TicketTypesPricing';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface PageParams {
    orgSlug: string;
    eventSlug: string;
}

export default async function BuyPage({ params }: { params: PageParams }) {
    const { orgSlug, eventSlug } = params;

    const event = await prisma.event.findFirst({
        where: { slug: eventSlug },
        include: { 
            organization: true,
            location: true,
        },
    });

    if (!event || event.organization?.slug !== orgSlug) {
        notFound();
    }

    const sections = (event.location?.sections as any[]) || [];

    return (
        <div className="min-h-screen bg-black text-white">
            <header className="border-b border-white/5 bg-black/40 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                    <Link
                        href={`/events/${orgSlug}/${eventSlug}`}
                        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors group"
                    >
                        <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                        <span className="text-xs font-bold uppercase tracking-widest">Back to {event.name}</span>
                    </Link>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex flex-col items-center gap-12">
                    <div className="w-full max-w-md">
                        <TicketTypesPricing sections={sections} />
                    </div>
                    <div className="w-full">
                        <SeatingMap eventId={event.id} />
                    </div>
                </div>
            </main>
        </div>
    );
}
