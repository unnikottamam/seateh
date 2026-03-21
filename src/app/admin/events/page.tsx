"use client"

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Eye, Armchair } from "lucide-react";
import AdminDataTable, { type Column } from "@/components/admin/AdminDataTable";
import EventDialog from "@/components/admin/EventDialog";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import Link from 'next/link';

interface Event {
    id: string
    name: string
    slug: string
    startDate: string
    endDate: string
    timezone: string
    image?: string | null
    youtubeVideoUrl?: string | null
    locationId: string
    organizationId: string
    organizationSlug: string
    locationName?: string
}

export default function AdminEventsPage() {
    const [events, setEvents] = useState<Event[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [organizations, setOrganizations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

    // Status Dialog State
    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
        onConfirm?: () => void
    }>({ open: false, type: "info", title: "", description: "" });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [eventsRes, locsRes, usersRes] = await Promise.all([
                fetch('/api/events'),
                fetch('/api/locations'),
                fetch('/api/users'),
            ]);
            if (eventsRes.ok) setEvents(await eventsRes.json());
            if (locsRes.ok) setLocations(await locsRes.json());
            if (usersRes.ok) {
                const users = await usersRes.json();
                setOrganizations(users.filter((u: any) => u.role === 'ORGANIZATION'));
            }
        } catch (error) {
            console.error('Failed to fetch data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleDelete = async (id: string) => {
        setStatusConfig({
            open: true,
            type: "confirm",
            title: "Delete Event?",
            description: "Are you sure you want to delete this event? This will also delete all associated seats.",
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/events/${id}`, { method: 'DELETE' });
                    if (res.ok) {
                        fetchData();
                    } else {
                        setStatusConfig({
                            open: true,
                            type: "error",
                            title: "Deletion Failed",
                            description: "Failed to delete event and its seats."
                        });
                    }
                } catch (error) {
                    console.error(error);
                }
            }
        });
    };

    const columns: Column<Event>[] = [
        {
            header: "Event Name",
            key: "name",
            className: "font-medium text-white",
            render: (row) => (
                <Link href={`/events/${row.organizationSlug}/${row.slug}`} target="_blank" className="hover:text-emerald-400 transition-colors">
                    {row.name}
                </Link>
            )
        },
        {
            header: "Location",
            key: "locationName",
            render: (row) => row.locationName || 'Unknown'
        },
        {
            header: "Date",
            key: "startDate",
            render: (row) => {
                try {
                    return new Intl.DateTimeFormat('en-CA', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: row.timezone || 'America/Vancouver'
                    }).format(new Date(row.startDate));
                } catch (e) {
                    return new Date(row.startDate).toLocaleDateString();
                }
            }
        },
        {
            header: "Actions",
            key: "actions",
            className: "text-right",
            render: (row) => (
                <div className="flex justify-end gap-2">
                    <Link href={`/events/${row.organizationSlug}/${row.slug}`} target="_blank">
                        <Button variant="ghost" size="icon" title="View Page">
                            <Eye size={16} />
                        </Button>
                    </Link>
                    <Link href={`/admin/events/${row.id}`}>
                        <Button variant="ghost" size="icon" title="Manage Seat Reservations" className="text-emerald-500 hover:text-emerald-400">
                            <Armchair size={16} />
                        </Button>
                    </Link>
                    <Button
                        variant="ghost"
                        size="icon"
                        title="Edit"
                        onClick={() => {
                            setSelectedEvent(row);
                            setDialogOpen(true);
                        }}
                    >
                        <Edit size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-400"
                        title="Delete"
                        onClick={() => handleDelete(row.id)}
                    >
                        <Trash2 size={16} />
                    </Button>
                </div>
            )
        }
    ];

    if (loading) return <div className="p-8 text-center text-gray-500 text-sm">Loading events...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Events</h1>
                    <p className="text-muted-foreground">Manage your shows and schedules.</p>
                </div>
                <Button className="gap-2" onClick={() => {
                    setSelectedEvent(null);
                    setDialogOpen(true);
                }}>
                    <Plus size={16} />
                    Create Event
                </Button>
            </div>

            <AdminDataTable
                columns={columns}
                data={events}
                searchKey="name"
                pageSize={10}
            />

            <EventDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                event={selectedEvent}
                locations={locations}
                organizations={organizations}
                onSuccess={fetchData}
            />

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </div>
    );
}
