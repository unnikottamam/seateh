"use client"

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Eye, Armchair, MapPin, LayoutGrid, Ticket } from "lucide-react";
import AdminDataTable, { type Column } from "@/components/admin/AdminDataTable";
import EventDialog from "@/components/admin/EventDialog";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Link from 'next/link';
import { authClient } from "@/lib/auth-client";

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
    const { data: session } = authClient.useSession();
    const isOrgUser = (session?.user as any)?.role === 'ORGANIZATION';

    const [events, setEvents] = useState<Event[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [organizations, setOrganizations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [noVenueAlert, setNoVenueAlert] = useState(false);
    const [typePickerOpen, setTypePickerOpen] = useState(false);
    const [selectedEventType, setSelectedEventType] = useState<"SEAT_SELECTION" | "TICKET_ONLY">("SEAT_SELECTION");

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
                    if (isOrgUser && locations.length === 0) {
                        setNoVenueAlert(true);
                        return;
                    }
                    setNoVenueAlert(false);
                    setSelectedEvent(null);
                    setTypePickerOpen(true);
                }}>
                    <Plus size={16} />
                    Create Event
                </Button>
            </div>

            {noVenueAlert && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-3 flex-1">
                        <div className="shrink-0 w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center">
                            <MapPin size={16} className="text-amber-400" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-amber-300">No venues found</p>
                            <p className="text-xs text-amber-400/70 mt-0.5">You need to create a venue before you can create an event.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Link href="/admin/locations" className="flex-1 sm:flex-none">
                            <Button size="sm" className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg">
                                Create Venue
                            </Button>
                        </Link>
                        <Button size="sm" variant="ghost" className="text-amber-400/60 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg" onClick={() => setNoVenueAlert(false)}>
                            Dismiss
                        </Button>
                    </div>
                </div>
            )}

            <AdminDataTable
                columns={columns}
                data={events}
                searchKey="name"
                pageSize={10}
            />

            {/* Event type picker (shown before EventDialog for new events) */}
            <Dialog open={typePickerOpen} onOpenChange={setTypePickerOpen}>
                <DialogContent onOpenChange={setTypePickerOpen} className="max-w-md border-neutral-800 bg-neutral-950 p-8">
                    <DialogHeader className="mb-6">
                        <DialogTitle className="text-2xl font-black tracking-tight text-white">Choose Event Type</DialogTitle>
                        <p className="text-sm text-gray-500 mt-1">Select how attendees will get their tickets.</p>
                    </DialogHeader>
                    <div className="grid gap-3">
                        {[
                            {
                                type: "SEAT_SELECTION" as const,
                                label: "Seat Selection",
                                description: "Attendees pick specific seats from an interactive seating map",
                                icon: LayoutGrid,
                                color: "emerald",
                            },
                            {
                                type: "TICKET_ONLY" as const,
                                label: "Tickets Only",
                                description: "Attendees select ticket types and quantities — no seat map",
                                icon: Ticket,
                                color: "violet",
                            },
                        ].map(({ type, label, description, icon: Icon, color }) => (
                            <button
                                key={type}
                                type="button"
                                onClick={() => {
                                    setSelectedEventType(type);
                                    setTypePickerOpen(false);
                                    setDialogOpen(true);
                                }}
                                className={`flex items-start gap-4 p-5 rounded-2xl border text-left transition-all hover:border-${color}-500/40 hover:bg-${color}-500/[0.06] border-neutral-800 bg-neutral-900/50 group`}
                            >
                                <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-${color}-500/20 transition-colors`}>
                                    <Icon size={18} className={`text-${color}-400`} />
                                </div>
                                <div>
                                    <p className="font-black text-white text-sm">{label}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{description}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>

            <EventDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                event={selectedEvent}
                locations={locations}
                organizations={organizations}
                onSuccess={fetchData}
                initialEventType={selectedEvent ? undefined : selectedEventType}
            />

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </div>
    );
}
