"use client"

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import SeatingMap from "@/components/SeatingMap";
import Link from 'next/link';

interface Event {
    id: string
    name: string
    slug: string
    eventType?: string
}

export default function AdminEventDetailPage() {
    const params = useParams();
    const id = params?.id as string;
    const router = useRouter();
    const [event, setEvent] = useState<Event | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const res = await fetch(`/api/events/${id}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.eventType === 'TICKET_ONLY') {
                        router.replace('/admin/events');
                        return;
                    }
                    setEvent(data);
                } else {
                    router.push('/admin/events');
                }
            } catch {
                router.push('/admin/events');
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchEvent();
    }, [id, router]);

    if (loading) return (
        <div className="p-8 text-center text-gray-500 text-sm">Loading event seating map...</div>
    );

    if (!event) return null;

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center gap-4 px-2">
                <Link href="/admin/events">
                    <Button variant="ghost" size="icon" className="rounded-full">
                        <ArrowLeft size={18} />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{event.name}</h1>
                    <p className="text-muted-foreground text-sm">
                        Seat Reservation Manager — click available seats and use "Reserve Seats" to manually book them.
                    </p>
                </div>
            </div>

            {/* Admin Seating Map */}
            <div className="rounded-2xl overflow-hidden border border-neutral-800">
                <SeatingMap eventId={id} isAdminMode={true} />
            </div>
        </div>
    );
}
