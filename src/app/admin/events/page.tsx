"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Eye, Armchair, MapPin, LayoutGrid, Ticket, Globe, Clock, CheckCircle2, CreditCard, AlertTriangle, Loader2, RotateCcw, XCircle, Ban, MessageSquareWarning, ExternalLink, Lock, LockOpen } from "lucide-react";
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
    cancellationReason?: string
    cancellationContactEmail?: string
    cancellationContactPhone?: string
    orderCount?: number
    ordersClosed?: boolean
    ordersCloseAt?: string | null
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

    // Request cancellation dialog state (org user)
    const [reqCancelDialogOpen, setReqCancelDialogOpen] = useState(false);
    const [reqCancelEvent, setReqCancelEvent] = useState<Event | null>(null);
    const [reqCancelReason, setReqCancelReason] = useState('');
    const [reqCancelEmail, setReqCancelEmail] = useState('');
    const [reqCancelPhone, setReqCancelPhone] = useState('');
    const [reqCancelSubmitting, setReqCancelSubmitting] = useState(false);

    // Close Orders dialog state
    const [closeOrdersDialogOpen, setCloseOrdersDialogOpen] = useState(false);
    const [closeOrdersEvent, setCloseOrdersEvent] = useState<Event | null>(null);
    const [closeOrdersSubmitting, setCloseOrdersSubmitting] = useState(false);

    // Cancel dialog state
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [cancelEvent, setCancelEvent] = useState<Event | null>(null);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelEmail, setCancelEmail] = useState('');
    const [cancelPhone, setCancelPhone] = useState('');
    const [cancelSubmitting, setCancelSubmitting] = useState(false);
    const [cancelOrderCount, setCancelOrderCount] = useState<number | null>(null);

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

    const handleDelete = async (event: Event) => {
        setStatusConfig({
            open: true,
            type: "confirm",
            title: "Delete Event?",
            description: `"${event.name}" will be hidden from all views. This is only allowed if there are no orders — cancel the event instead if orders exist.`,
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/events/${event.id}`, { method: 'DELETE' });
                    if (res.ok) {
                        fetchData(isAdmin);
                    } else {
                        const err = await res.json();
                        setStatusConfig({
                            open: true,
                            type: "error",
                            title: "Deletion Failed",
                            description: err.error || "Failed to delete event."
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
    const isSuperAdmin = userRole === 'SUPER_ADMIN';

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

        // Paid event — always show the gateway picker so the user can confirm which account is used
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

    const handleRevert = async (event: Event) => {
        setStatusConfig({
            open: true, type: 'confirm',
            title: 'Revert to Pending Review?',
            description: `"${event.name}" will be moved back to Pending Review. This is only allowed if there are no orders.`,
            onConfirm: async () => {
                const res = await fetch(`/api/events/${event.id}/revert`, { method: 'POST' });
                if (res.ok) {
                    fetchData(isAdmin);
                } else {
                    const err = await res.json();
                    setStatusConfig({ open: true, type: 'error', title: 'Revert Failed', description: err.error || 'Failed to revert event.' });
                }
            },
        });
    };

    const openCancelDialog = async (event: Event) => {
        setCancelEvent(event);
        setCancelReason(event.cancellationReason || '');
        setCancelEmail(event.cancellationContactEmail || '');
        setCancelPhone(event.cancellationContactPhone || '');
        setCancelOrderCount(null);
        setCancelDialogOpen(true);
        // Fetch order count for this event (lightweight)
        fetch(`/api/orders?eventId=${event.id}&count=1`)
            .then(r => r.ok ? r.json() : null)
            .then(data => { if (data) setCancelOrderCount(data.count); })
            .catch(() => { /* non-blocking */ });
    };

    const handleCancelSubmit = async () => {
        if (!cancelEvent || !cancelReason.trim() || !cancelEmail.trim()) return;
        setCancelSubmitting(true);
        try {
            const res = await fetch(`/api/events/${cancelEvent.id}/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    cancellationReason: cancelReason,
                    cancellationContactEmail: cancelEmail,
                    cancellationContactPhone: cancelPhone || undefined,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                setCancelDialogOpen(false);
                fetchData(isAdmin);
                setStatusConfig({
                    open: true, type: 'success',
                    title: 'Event Cancelled',
                    description: data.notifiedCount > 0
                        ? `Event cancelled. ${data.notifiedCount} customer(s) have been notified by email.`
                        : 'Event cancelled successfully.',
                });
            } else {
                const err = await res.json();
                setStatusConfig({ open: true, type: 'error', title: 'Cancellation Failed', description: err.error || 'Failed to cancel event.' });
            }
        } catch { console.error('Failed to cancel event'); }
        finally { setCancelSubmitting(false); }
    };

    const handleRequestCancelSubmit = async () => {
        if (!reqCancelEvent || !reqCancelReason.trim() || !reqCancelEmail.trim()) return;
        setReqCancelSubmitting(true);
        try {
            const res = await fetch(`/api/events/${reqCancelEvent.id}/request-cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    cancellationReason: reqCancelReason,
                    cancellationContactEmail: reqCancelEmail,
                    cancellationContactPhone: reqCancelPhone || undefined,
                }),
            });
            if (res.ok) {
                setReqCancelDialogOpen(false);
                fetchData(isAdmin);
                setStatusConfig({
                    open: true, type: 'success',
                    title: 'Cancellation Requested',
                    description: 'Your cancellation request has been submitted. Admins have been notified and the event is now locked pending their decision.',
                });
            } else {
                const err = await res.json();
                setStatusConfig({ open: true, type: 'error', title: 'Request Failed', description: err.error || 'Failed to submit cancellation request.' });
            }
        } catch { console.error('Failed to request cancellation'); }
        finally { setReqCancelSubmitting(false); }
    };

    const handleToggleOrdersClosed = async (closedValue: boolean) => {
        if (!closeOrdersEvent) return;
        setCloseOrdersSubmitting(true);
        try {
            const res = await fetch(`/api/events/${closeOrdersEvent.id}/close-orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ closed: closedValue }),
            });
            if (res.ok) {
                setCloseOrdersDialogOpen(false);
                fetchData(isAdmin);
            } else {
                const err = await res.json();
                setStatusConfig({ open: true, type: 'error', title: 'Action Failed', description: err.error || 'Failed to update order status.' });
            }
        } catch { console.error('Failed to toggle orders closed'); }
        finally { setCloseOrdersSubmitting(false); }
    };

    const columns: Column<Event>[] = [
        {
            header: "Event Name",
            key: "name",
            className: "font-medium text-white",
            render: (row) => (
                <div className="flex items-center gap-2">
                    <span className="text-white font-medium">{row.name}</span>
                    {row.status === 'PUBLISHED' && row.organizationSlug && row.slug && (
                        <Link
                            href={`/events/${row.organizationSlug}/${row.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="text-emerald-400 hover:text-emerald-300 transition-colors shrink-0"
                            title="View live event"
                        >
                            <ExternalLink size={13} />
                        </Link>
                    )}
                </div>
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
                <div className="flex flex-col gap-1">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        row.status === 'PUBLISHED'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : row.status === 'PENDING_REVIEW'
                                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                : row.status === 'CANCELLED'
                                    ? 'bg-red-500/10 border-red-500/20 text-red-400'
                                    : row.status === 'CANCELLATION_REQUESTED'
                                        ? 'bg-orange-500/10 border-orange-500/20 text-orange-400'
                                        : 'bg-neutral-800/60 border-neutral-700/40 text-gray-500'
                    }`}>
                        {row.status === 'PUBLISHED' ? <Globe size={10} />
                            : row.status === 'PENDING_REVIEW' ? <CheckCircle2 size={10} />
                            : row.status === 'CANCELLED' ? <Ban size={10} />
                            : row.status === 'CANCELLATION_REQUESTED' ? <MessageSquareWarning size={10} />
                            : <Clock size={10} />}
                        {row.status === 'PUBLISHED' ? 'Published'
                            : row.status === 'PENDING_REVIEW' ? 'Pending Review'
                            : row.status === 'CANCELLED' ? 'Cancelled'
                            : row.status === 'CANCELLATION_REQUESTED' ? 'Cancel Requested'
                            : 'Draft'}
                    </span>
                    {row.status === 'PUBLISHED' && row.ordersClosed && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-rose-500/10 border border-rose-500/20 text-rose-400">
                            <Lock size={8} /> Orders Closed
                        </span>
                    )}
                </div>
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
                const isLocked = row.status === 'CANCELLED' || row.status === 'CANCELLATION_REQUESTED';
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
                        {isSuperAdmin && row.status === 'PUBLISHED' && !row.orderCount && (
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Revert to Pending Review"
                                onClick={() => handleRevert(row)}
                                className="text-sky-400 hover:text-sky-300"
                            >
                                <RotateCcw size={15} />
                            </Button>
                        )}
                        {isOrgUser && canManage && row.status === 'PUBLISHED' && (
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Request Cancellation"
                                onClick={() => { setReqCancelEvent(row); setReqCancelReason(''); setReqCancelEmail(''); setReqCancelPhone(''); setReqCancelDialogOpen(true); }}
                                className="text-orange-400 hover:text-orange-300"
                            >
                                <MessageSquareWarning size={15} />
                            </Button>
                        )}
                        {isSuperAdmin && row.status !== 'CANCELLED' && row.status !== 'DRAFT' && (
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Cancel Event"
                                onClick={() => openCancelDialog(row)}
                                className="text-red-400 hover:text-red-300"
                            >
                                <Ban size={15} />
                            </Button>
                        )}
                        {!isLocked && row.eventType !== 'TICKET_ONLY' && (
                            <Link href={`/admin/events/${row.id}`}>
                                <Button variant="ghost" size="icon" title="Manage Seat Reservations" className="text-emerald-500 hover:text-emerald-400">
                                    <Armchair size={16} />
                                </Button>
                            </Link>
                        )}
                        {/* Close / Reopen Orders button — PUBLISHED events only, visible to canManage users */}
                        {!isLocked && row.status === 'PUBLISHED' && canManage && (
                            row.ordersClosed ? (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Reopen Orders"
                                    onClick={() => { setCloseOrdersEvent(row); setCloseOrdersDialogOpen(true); }}
                                    className="text-emerald-400 hover:text-emerald-300"
                                >
                                    <LockOpen size={15} />
                                </Button>
                            ) : (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Close Orders"
                                    onClick={() => { setCloseOrdersEvent(row); setCloseOrdersDialogOpen(true); }}
                                    className="text-rose-400 hover:text-rose-300"
                                >
                                    <Lock size={15} />
                                </Button>
                            )
                        )}
                        {!isLocked && canManage && (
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
                        )}
                        {!isLocked && isSuperAdmin && !row.orderCount && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-400"
                                title="Delete"
                                onClick={() => handleDelete(row)}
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

            {/* Request Cancellation Dialog (org user) */}
            <Dialog open={reqCancelDialogOpen} onOpenChange={(open) => { if (!reqCancelSubmitting) setReqCancelDialogOpen(open); }}>
                <DialogContent
                    onOpenChange={(open) => { if (!reqCancelSubmitting) setReqCancelDialogOpen(open); }}
                    className="max-w-md border-neutral-800 bg-neutral-950 p-8"
                >
                    <DialogHeader className="mb-6">
                        <div className="flex items-center gap-3 mb-1">
                            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                                <MessageSquareWarning size={18} className="text-orange-400" />
                            </div>
                            <DialogTitle className="text-xl font-black tracking-tight text-white">Request Cancellation</DialogTitle>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                            {reqCancelEvent?.name && <><span className="text-gray-300 font-bold">{reqCancelEvent.name}</span> — </>}
                            Your request will be sent to administrators for review. The event will be locked until a decision is made.
                        </p>
                    </DialogHeader>

                    <div className="space-y-4 mb-6">
                        <div className="space-y-1.5">
                            <label className="text-xs font-black uppercase tracking-widest text-gray-400">
                                Reason for Cancellation <span className="text-red-400">*</span>
                            </label>
                            <textarea
                                rows={4}
                                value={reqCancelReason}
                                onChange={e => setReqCancelReason(e.target.value)}
                                placeholder="Explain why you need to cancel this event…"
                                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 resize-none focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 transition-all"
                                disabled={reqCancelSubmitting}
                            />
                        </div>
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-4 space-y-3">
                            <p className="text-xs font-black uppercase tracking-widest text-amber-400">Refund Contact Info</p>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                SeatEh is not involved in payments or refunds — this is entirely the organizer's responsibility.
                                Customers will be directed to contact the organizer directly using the info below.
                            </p>
                            <div className="space-y-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-400">
                                        Contact Email <span className="text-red-400">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        value={reqCancelEmail}
                                        onChange={e => setReqCancelEmail(e.target.value)}
                                        placeholder="organizer@example.com"
                                        className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                                        disabled={reqCancelSubmitting}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-400">
                                        Contact Phone <span className="text-gray-600">(optional)</span>
                                    </label>
                                    <input
                                        type="tel"
                                        value={reqCancelPhone}
                                        onChange={e => setReqCancelPhone(e.target.value)}
                                        placeholder="+1 (555) 000-0000"
                                        className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                                        disabled={reqCancelSubmitting}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-3">
                            <p className="text-xs text-gray-500 leading-relaxed">
                                Administrators will review your request and contact you if needed. Once approved, all ticket holders will be notified of the cancellation.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                            variant="ghost"
                            className="flex-1 sm:flex-none text-gray-400 hover:text-white border border-neutral-800"
                            onClick={() => setReqCancelDialogOpen(false)}
                            disabled={reqCancelSubmitting}
                        >
                            Keep Event
                        </Button>
                        <Button
                            className="flex-1 sm:flex-none gap-2 bg-orange-600 hover:bg-orange-700 text-white"
                            disabled={!reqCancelReason.trim() || !reqCancelEmail.trim() || reqCancelSubmitting}
                            onClick={handleRequestCancelSubmit}
                        >
                            {reqCancelSubmitting && <Loader2 size={14} className="animate-spin" />}
                            Submit Request
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Cancel Event Dialog */}
            <Dialog open={cancelDialogOpen} onOpenChange={(open) => { if (!cancelSubmitting) setCancelDialogOpen(open); }}>
                <DialogContent
                    onOpenChange={(open) => { if (!cancelSubmitting) setCancelDialogOpen(open); }}
                    className="max-w-lg border-neutral-800 bg-neutral-950 p-8"
                >
                    <DialogHeader className="mb-6">
                        <div className="flex items-center gap-3 mb-1">
                            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                                <Ban size={18} className="text-red-400" />
                            </div>
                            <DialogTitle className="text-xl font-black tracking-tight text-white">Cancel Event</DialogTitle>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                            {cancelEvent?.name && <><span className="text-gray-300 font-bold">{cancelEvent.name}</span> — </>}
                            This action cannot be undone.
                            {cancelOrderCount !== null && cancelOrderCount > 0 && (
                                <span className="text-amber-400 font-bold"> {cancelOrderCount} customer(s) will be notified by email.</span>
                            )}
                            {cancelOrderCount === 0 && (
                                <span className="text-gray-500"> No orders — no customer emails will be sent.</span>
                            )}
                        </p>
                    </DialogHeader>

                    <div className="space-y-4 mb-6">
                        <div className="space-y-1.5">
                            <label className="text-xs font-black uppercase tracking-widest text-gray-400">
                                Cancellation Reason <span className="text-red-400">*</span>
                            </label>
                            <textarea
                                rows={3}
                                value={cancelReason}
                                onChange={e => setCancelReason(e.target.value)}
                                placeholder="Explain why this event is being cancelled…"
                                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 resize-none focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20 transition-all"
                                disabled={cancelSubmitting}
                            />
                        </div>

                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-4 space-y-3">
                            <p className="text-xs font-black uppercase tracking-widest text-amber-400">Refund Contact Info</p>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                SeatEh is not involved in payments or refunds — this is entirely the organizer's responsibility.
                                Customers will be directed to contact the organizer directly using the info below.
                            </p>
                            <div className="space-y-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-400">
                                        Contact Email <span className="text-red-400">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        value={cancelEmail}
                                        onChange={e => setCancelEmail(e.target.value)}
                                        placeholder="organizer@example.com"
                                        className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                                        disabled={cancelSubmitting}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-400">
                                        Contact Phone <span className="text-gray-600">(optional)</span>
                                    </label>
                                    <input
                                        type="tel"
                                        value={cancelPhone}
                                        onChange={e => setCancelPhone(e.target.value)}
                                        placeholder="+1 (555) 000-0000"
                                        className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                                        disabled={cancelSubmitting}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                            variant="ghost"
                            className="flex-1 sm:flex-none text-gray-400 hover:text-white border border-neutral-800"
                            onClick={() => setCancelDialogOpen(false)}
                            disabled={cancelSubmitting}
                        >
                            Keep Event
                        </Button>
                        <Button
                            className="flex-1 sm:flex-none gap-2 bg-red-600 hover:bg-red-700 text-white"
                            disabled={!cancelReason.trim() || !cancelEmail.trim() || cancelSubmitting}
                            onClick={handleCancelSubmit}
                        >
                            {cancelSubmitting && <Loader2 size={14} className="animate-spin" />}
                            Cancel Event{cancelOrderCount !== null && cancelOrderCount > 0 ? ` & Notify ${cancelOrderCount} Customer(s)` : ''}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Close / Reopen Orders Dialog */}
            <Dialog open={closeOrdersDialogOpen} onOpenChange={(open) => { if (!closeOrdersSubmitting) setCloseOrdersDialogOpen(open); }}>
                <DialogContent
                    onOpenChange={(open) => { if (!closeOrdersSubmitting) setCloseOrdersDialogOpen(open); }}
                    className="max-w-md border-neutral-800 bg-neutral-950 p-8"
                >
                    <DialogHeader className="mb-6">
                        <div className="flex items-center gap-3 mb-1">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${closeOrdersEvent?.ordersClosed ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-rose-500/10 border-rose-500/20'}`}>
                                {closeOrdersEvent?.ordersClosed
                                    ? <LockOpen size={18} className="text-emerald-400" />
                                    : <Lock size={18} className="text-rose-400" />
                                }
                            </div>
                            <DialogTitle className="text-xl font-black tracking-tight text-white">
                                {closeOrdersEvent?.ordersClosed ? 'Reopen Orders' : 'Close Orders'}
                            </DialogTitle>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                            {closeOrdersEvent?.ordersClosed ? (
                                <>
                                    Reopening orders for <span className="text-gray-300 font-bold">{closeOrdersEvent?.name}</span> will allow visitors to purchase tickets again.
                                </>
                            ) : (
                                <>
                                    Closing orders for <span className="text-gray-300 font-bold">{closeOrdersEvent?.name}</span> will prevent any new ticket purchases. Existing orders are not affected.
                                </>
                            )}
                        </p>
                    </DialogHeader>

                    {!closeOrdersEvent?.ordersClosed && (
                        <div className="mb-6 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-4 flex items-start gap-3">
                            <Lock size={14} className="text-rose-400 shrink-0 mt-0.5" />
                            <p className="text-xs text-rose-300 leading-relaxed">
                                Once closed, visitors will see a <strong>&quot;Sales Closed&quot;</strong> message and the Buy Tickets button will be disabled. You can reopen at any time.
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                            variant="ghost"
                            className="flex-1 sm:flex-none text-gray-400 hover:text-white border border-neutral-800"
                            onClick={() => setCloseOrdersDialogOpen(false)}
                            disabled={closeOrdersSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            className={`flex-1 sm:flex-none gap-2 ${closeOrdersEvent?.ordersClosed ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'} text-white`}
                            disabled={closeOrdersSubmitting}
                            onClick={() => handleToggleOrdersClosed(!closeOrdersEvent?.ordersClosed)}
                        >
                            {closeOrdersSubmitting && <Loader2 size={14} className="animate-spin" />}
                            {closeOrdersEvent?.ordersClosed ? 'Reopen Orders' : 'Close Orders'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
