import SeatingMap from '@/components/SeatingMap';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import prisma from "@/lib/prisma";

export default async function EventPage({ params }) {
    const { id } = await params;

    // Validate UUID format to prevent Prisma from throwing an error
    const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

    let event = null;

    if (isValidUUID) {
        event = await prisma.event.findUnique({
            where: { id: id },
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
            <SeatingMap eventId={id} />
        </div>
    );
}
