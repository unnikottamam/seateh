"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Eye, Armchair, MapPin, LayoutGrid, Ticket, Globe, Clock, CheckCircle2, CreditCard, AlertTriangle, Loader2 } from "lucide-react";
import AdminDataTable, { type Column } from "@/components/admin/AdminDataTable";
import EventDialog from "@/components/admin/EventDialog";
import EventPreviewDialog from "@/components/admin/EventPreviewDialog";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Link from 'next/link';
import { authClient } from "@/lib/auth-client";

interface Event {
    id: string
    name: string
    slug: string
    eventType?: string
    startDate: string
    endDate: string
    timezone: string
    image?: string | null
    youtubeVideoUrl?: string | null
    locationId: string
    organizationId: string
    organizationSlug: string
    locationName?: string
    status: string
    locationStatus?: string
    isFree?: boolean
    ticketTypes?: unknown
}

export default function AdminEventsPage() {
    const { data: session } = authClient.useSession();
    const isOrgUser = (session?.user as any)?.role === 'ORGANIZATION';

    const [events, setEvents] = useState<Event[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [organizations, setOrganizations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const initialLoadDone = useRef(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [noVenueAlert, setNoVenueAlert] = useState(false);
    const [typePickerOpen, setTypePickerOpen] = useState(false);
    const [typePickerNoVenue, setTypePickerNoVenue] = useState<"SEAT_SELECTION" | "TICKET_ONLY" | null>(null);
    const [selectedEventType, setSelectedEventType] = useState<"SEAT_SELECTION" | "TICKET_ONLY">("SEAT_SELECTION");
    const [previewEvent, setPreviewEvent] = useState<Event | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    // Gateway Picker State
    const [gatewayPickerOpen, setGatewayPickerOpen] = useState(false);
    const [gatewayPickerGateways, setGatewayPickerGateways] = useState<any[]>([]);
    const [gatewayPickerLoading, setGatewayPickerLoading] = useState(false);
    const [gatewayPickerSubmitting, setGatewayPickerSubmitting] = useState(false);
    const [selectedGatewayId, setSelectedGatewayId] = useState<string | null>(null);
    const [pendingPublishEvent, setPendingPublishEvent] = useState<Event | null>(null);
    const [pendingPublishAction, setPendingPublishAction] = useState<'submit' | 'approve' | null>(null);

    // Status Dialog State
    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
        onConfirm?: () => void
        action?: React.ReactNode
    }>({ open: false, type: "info", title: "", description: "" });

    const fetchData = async (adminFetch = false) => {
        if (!initialLoadDone.current) setLoading(true);
        try {
            const requests: Promise<Response>[] = [fetch('/api/events'), fetch('/api/locations')];
            if (adminFetch) requests.push(fetch('/api/users'));
            const [eventsRes, locsRes, usersRes] = await Promise.all(requests);
            const locsData = locsRes.ok ? await locsRes.json() : [];
            if (locsRes.ok) setLocations(locsData);
            if (eventsRes.ok) {
                const eventsData = await eventsRes.json();
                setEvents(eventsData.map((e: any) => ({
                    ...e,
                    locationStatus: e.locationStatus || locsData.find((l: any) => l.id === e.locationId)?.status || 'DRAFT'
                })));
            }
            if (usersRes?.ok) {
                const users = await usersRes.json();
                setOrganizations(users.filter((u: any) => u.role === 'ORGANIZATION'));
            }
        } catch (error) {
            console.error('Failed to fetch data');
        } finally {
            initialLoadDone.current = true;
            setLoading(false);
        }
    };

    useEffect(() => {
        if (session === undefined) return; // wait for session to resolve
        const role = (session?.user as any)?.role;
        const adminFetch = role === 'ADMIN' || role === 'SUPER_ADMIN';
        fetchData(adminFetch);
    }, [session]);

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
                        fetchData(isAdmin);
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

    const userRole = (session?.user as any)?.role;
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';

    // Returns true if the event requires no payment gateway (free flag or all prices zero)
    const isEffectivelyFree = (event: Event): boolean => {
        if (event.isFree) return true;

        if (event.eventType === 'TICKET_ONLY') {
            const config = event.ticketTypes as any;
            const tts: any[] = config?.ticketTypes || [];
            if (!tts.length) return true;
            return tts.every((tt: any) => {
                if ((tt.basePrice ?? 0) > 0) return false;
                return Object.values(tt.prices || {}).every((p: any) => !p || Number(p) === 0);
            });
        }

        if (event.eventType === 'SEAT_SELECTION') {
            const loc = locations.find((l: any) => l.id === event.locationId);
            const sections: any[] = (loc as any)?.sections || [];
            if (!sections.length) return true;
            return sections.every((s: any) => !s.price || Number(s.price) === 0);
        }

        return false;
    };

    const openGatewayPicker = async (event: Event, action: 'submit' | 'approve') => {
        if (action === 'submit' && event.locationStatus !== 'PUBLISHED') {
            setStatusConfig({
                open: true, type: "error",
                title: "Venue Not Published",
                description: "The venue for this event must be published before you can submit it for review.",
                action: (
                    <Link href={`/admin/locations?highlight=${event.locationId}`}>
                        <Button size="sm" className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl">
                            Go to Venue →
                        </Button>
                    </Link>
                ),
            });
            return;
        }

        // Effectively free events skip gateway picker — go straight to confirmation
        if (isEffectivelyFree(event)) {
            const title = action === 'submit' ? "Submit Event for Review?" : "Approve & Publish Event?";
            const description = action === 'submit'
                ? "Your event will be submitted to administrators for review. Once approved it will go live."
                : `Publishing "${event.name}" will make it visible to the public immediately. This cannot be undone.`;
            setStatusConfig({
                open: true, type: "confirm", title, description,
                onConfirm: () => executePublish(event, action, null),
            });
            return;
        }

        const orgId = isAdmin ? event.organizationId : (session?.user as any)?.id;
        setPendingPublishEvent(event);
        setPendingPublishAction(action);
        setSelectedGatewayId(null);
        setGatewayPickerGateways([]);
        setGatewayPickerLoading(true);
        setGatewayPickerOpen(true);

        try {
            const res = await fetch(`/api/organizations/${orgId}/gateways`);
            if (res.ok) {
                const gws = await res.json();
                setGatewayPickerGateways(gws);
                const def = gws.find((g: any) => g.isDefault);
                if (def) setSelectedGatewayId(def.id);
            }
        } finally {
            setGatewayPickerLoading(false);
        }
    };

    const executePublish = async (event: Event, action: 'submit' | 'approve', gatewayId: string | null) => {
        setGatewayPickerSubmitting(true);
        try {
            const res = await fetch(`/api/events/${event.id}/publish`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentGatewayId: gatewayId }),
            });
            setGatewayPickerOpen(false);
            if (res.ok) {
                fetchData(isAdmin);
            } else {
                const err = await res.json();
                setStatusConfig({
                    open: true, type: "error",
                    title: action === 'submit' ? "Submission Failed" : "Approval Failed",
                    description: err.error || "Operation failed."
                });
            }
        } catch { console.error('Failed to publish event'); }
        finally { setGatewayPickerSubmitting(false); }
    };

    const handleSubmitForReview = (event: Event) => openGatewayPicker(event, 'submit');
    const handleApprove = (event: Event) => openGatewayPicker(event, 'approve');

    const columns: Column<Event>[] = [
        {
            header: "Event Name",
            key: "name",
            className: "font-medium text-white",
            render: (row) => (
                <span className="text-white font-medium">
                    {row.name}
                </span>
            )
        },
        {
            header: "Location",
            key: "locationName",
            render: (row) => row.locationName || 'Unknown'
        },
        {
            header: "Status",
            key: "status",
            render: (row) => (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                    row.status === 'PUBLISHED'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : row.status === 'PENDING_REVIEW'
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                            : 'bg-neutral-800/60 border-neutral-700/40 text-gray-500'
                }`}>
                    {row.status === 'PUBLISHED' ? <Globe size={10} /> : row.status === 'PENDING_REVIEW' ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                    {row.status === 'PUBLISHED' ? 'Published' : row.status === 'PENDING_REVIEW' ? 'Pending Review' : 'Draft'}
                </span>
            )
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
            render: (row) => {
                const canManage = !isOrgUser || row.organizationId === (session?.user as any)?.id;
                return (
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Preview"
                            onClick={() => { setPreviewEvent(row); setPreviewOpen(true); }}
                            className="text-blue-400 hover:text-blue-300"
                        >
                            <Eye size={16} />
                        </Button>
                        {canManage && row.status === 'DRAFT' && (
                            <Button
                                variant="ghost"
                                size="icon"
                                title={isAdmin ? "Publish Event" : "Submit for Review"}
                                onClick={() => isAdmin ? handleApprove(row) : handleSubmitForReview(row)}
                                className="text-amber-500 hover:text-amber-400"
                            >
                                <Globe size={16} />
                            </Button>
                        )}
                        {isAdmin && row.status === 'PENDING_REVIEW' && (
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Approve & Publish"
                                onClick={() => handleApprove(row)}
                                className="text-emerald-500 hover:text-emerald-400"
                            >
                                <CheckCircle2 size={16} />
                            </Button>
                        )}
                        {row.eventType !== 'TICKET_ONLY' && (
                            <Link href={`/admin/events/${row.id}`}>
                                <Button variant="ghost" size="icon" title="Manage Seat Reservations" className="text-emerald-500 hover:text-emerald-400">
                                    <Armchair size={16} />
                                </Button>
                            </Link>
                        )}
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
                        {(!isOrgUser) && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-400"
                                title="Delete"
                                onClick={() => handleDelete(row.id)}
                            >
                                <Trash2 size={16} />
                            </Button>
                        )}
                    </div>
                );
            }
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
            <Dialog open={typePickerOpen} onOpenChange={(open) => { setTypePickerOpen(open); if (!open) setTypePickerNoVenue(null); }}>
                <DialogContent onOpenChange={(open) => { setTypePickerOpen(open); if (!open) setTypePickerNoVenue(null); }} className="max-w-md border-neutral-800 bg-neutral-950 p-8">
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
                        ].map(({ type, label, description, icon: Icon, color }) => {
                            const hasMatchingVenue = locations.some(loc => {
                                const hasMap = Array.isArray((loc as any).seatingMap) ? (loc as any).seatingMap.length > 0 : !!(loc as any).seatingMap;
                                return type === 'SEAT_SELECTION' ? hasMap : !hasMap;
                            });
                            return (
                            <div key={type}>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!hasMatchingVenue) {
                                        setTypePickerNoVenue(type);
                                        return;
                                    }
                                    setTypePickerNoVenue(null);
                                    setSelectedEventType(type);
                                    setTypePickerOpen(false);
                                    setDialogOpen(true);
                                }}
                                className={`w-full flex items-start gap-4 p-5 rounded-2xl border text-left transition-all hover:border-${color}-500/40 hover:bg-${color}-500/[0.06] border-neutral-800 bg-neutral-900/50 group`}
                            >
                                <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-${color}-500/20 transition-colors`}>
                                    <Icon size={18} className={`text-${color}-400`} />
                                </div>
                                <div>
                                    <p className="font-black text-white text-sm">{label}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{description}</p>
                                </div>
                            </button>
                            {typePickerNoVenue === type && (
                                <div className="mt-2 flex items-start gap-2 px-3 py-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                                    <MapPin size={13} className="text-amber-400 shrink-0 mt-0.5" />
                                    <p className="text-xs text-amber-300 font-bold">
                                        {type === 'SEAT_SELECTION'
                                            ? 'No seat-selection venues found. Create a venue with a seating map first.'
                                            : 'No ticket-only venues found. Create a ticket-only venue first.'}
                                    </p>
                                </div>
                            )}
                            </div>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>

            <EventDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                event={selectedEvent}
                locations={locations}
                organizations={organizations}
                onSuccess={() => fetchData(isAdmin)}
                initialEventType={selectedEvent ? undefined : selectedEventType}
            />

            <EventPreviewDialog
                open={previewOpen}
                onOpenChange={setPreviewOpen}
                event={previewEvent}
                locations={locations}
            />

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />

            {/* Payment Gateway Picker */}
            <Dialog open={gatewayPickerOpen} onOpenChange={(open) => { if (!gatewayPickerSubmitting) setGatewayPickerOpen(open); }}>
                <DialogContent
                    onOpenChange={(open) => { if (!gatewayPickerSubmitting) setGatewayPickerOpen(open); }}
                    className="max-w-md border-neutral-800 bg-neutral-950 p-8"
                >
                    <DialogHeader className="mb-6">
                        <div className="flex items-center gap-3 mb-1">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                <CreditCard size={18} className="text-emerald-400" />
                            </div>
                            <DialogTitle className="text-xl font-black tracking-tight text-white">
                                {pendingPublishAction === 'submit' ? 'Submit for Review' : 'Approve & Publish'}
                            </DialogTitle>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                            Select which Stripe account will process ticket sales for this event.
                        </p>
                    </DialogHeader>

                    <div className="space-y-3 mb-6">
                        {gatewayPickerLoading ? (
                            <div className="flex items-center justify-center py-8 gap-2 text-gray-500">
                                <Loader2 size={16} className="animate-spin" />
                                <span className="text-sm">Loading payment gateways…</span>
                            </div>
                        ) : gatewayPickerGateways.length === 0 ? (
                            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 space-y-3">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-black text-amber-300">Payment Setup Incomplete</p>
                                        <p className="text-xs text-amber-400/70 mt-1 leading-relaxed">
                                            No payment gateways found. Add a Stripe account to your profile before publishing paid events.
                                        </p>
                                    </div>
                                </div>
                                <Link href="/admin/profile#payment-gateway" onClick={() => setGatewayPickerOpen(false)}>
                                    <Button size="sm" className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl">
                                        Go to Payment Settings →
                                    </Button>
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {gatewayPickerGateways.map((gw) => (
                                    <button
                                        key={gw.id}
                                        type="button"
                                        onClick={() => setSelectedGatewayId(gw.id)}
                                        className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                                            selectedGatewayId === gw.id
                                                ? 'border-emerald-500/50 bg-emerald-500/[0.08] ring-1 ring-emerald-500/30'
                                                : 'border-neutral-800 bg-neutral-900/50 hover:border-neutral-700 hover:bg-neutral-800/50'
                                        }`}
                                    >
                                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                            selectedGatewayId === gw.id ? 'border-emerald-400' : 'border-neutral-600'
                                        }`}>
                                            {selectedGatewayId === gw.id && (
                                                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold text-white">{gw.label}</span>
                                                {gw.isDefault && (
                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                                                        Default
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-0.5 truncate">
                                                Stripe · {gw.publishableKey?.slice(0, 14)}…
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                            variant="ghost"
                            className="flex-1 sm:flex-none text-gray-400 hover:text-white border border-neutral-800"
                            onClick={() => setGatewayPickerOpen(false)}
                            disabled={gatewayPickerSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="flex-1 sm:flex-none gap-2"
                            disabled={!selectedGatewayId || gatewayPickerLoading || gatewayPickerSubmitting}
                            onClick={() => pendingPublishEvent && executePublish(pendingPublishEvent, pendingPublishAction!, selectedGatewayId)}
                        >
                            {gatewayPickerSubmitting && <Loader2 size={14} className="animate-spin" />}
                            {pendingPublishAction === 'submit' ? 'Submit for Review' : 'Approve & Publish'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
