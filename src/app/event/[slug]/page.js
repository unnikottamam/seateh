import SeatingMap from '@/components/SeatingMap';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import prisma from "@/lib/prisma";

export default async function EventPage({ params }) {
    const { slug } = await params;

    let event = null;

    if (slug) {
        event = await prisma.event.findUnique({
            where: { slug: slug },
            include: { location: true }
        });
    }

    if (!event) {
        return (
            <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center flex-col p-4">
                <h1 className="text-2xl font-bold mb-4">Event Not Found</h1>
                <Link href="/" className="text-blue-500 hover:underline">Back to Events</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral-950 text-white">
            <header className="p-6 border-b border-neutral-800 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                    <ArrowLeft size={20} />
                    Back
                </Link>
                <h1 className="text-xl font-bold">{event.name}</h1>
                <div className="w-20"></div> {/* Spacer */}
            </header>

            {/* SeatingMap is a Client Component, so we pass the ID to it */}
            <SeatingMap eventId={event.id} />
        </div>
    );
}
