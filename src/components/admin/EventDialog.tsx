"use client"

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, LayoutGrid, Ticket, ChevronDown, ChevronRight, Pencil, Globe, CreditCard, AlertTriangle, Percent, Receipt } from "lucide-react";
import { useEffect, useRef, useState, useMemo } from "react";
import { Select } from "@/components/ui/select";
import DateTimePicker from "@/components/ui/date-time-picker";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { cn } from "@/lib/utils";

import { authClient } from "@/lib/auth-client";
import CloudinaryUpload from "./CloudinaryUpload";
import EventFaqEditor, { type FaqItem } from "./EventFaqEditor";
import EventTicketTypesEditor, {
    type EventTicketConfig,
    type EventTicketConstraints,
    normaliseTicketConfig,
} from "./EventTicketTypesEditor";

const CANADIAN_TIMEZONES = [
    { label: "Pacific Time (Vancouver)", value: "America/Vancouver" },
    { label: "Mountain Time (Edmonton)", value: "America/Edmonton" },
    { label: "Central Time (Winnipeg)", value: "America/Winnipeg" },
    { label: "Central Time (Regina - no DST)", value: "America/Regina" },
    { label: "Eastern Time (Toronto)", value: "America/Toronto" },
    { label: "Atlantic Time (Halifax)", value: "America/Halifax" },
    { label: "Newfoundland Time (St. John's)", value: "America/St_Johns" },
];

const EVENT_TYPES = [
    {
        value: "SEAT_SELECTION",
        label: "Seat Selection",
        description: "Attendees pick specific seats from an interactive seating map",
        icon: LayoutGrid,
    },
    {
        value: "TICKET_ONLY",
        label: "Tickets Only",
        description: "Attendees select ticket types and quantities — no seat map",
        icon: Ticket,
    },
] as const;

const eventSchema = z.object({
    eventType: z.enum(["SEAT_SELECTION", "TICKET_ONLY"]),
    name: z.string().min(2, "Name must be at least 2 characters"),
    slug: z.string().min(2, "Slug must be at least 2 characters").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    timezone: z.string().min(1, "Timezone is required"),
    image: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    refundable: z.boolean().optional(),
    isFree: z.boolean().optional(),
    paymentGatewayId: z.string().optional().nullable(),
    youtubeVideoUrl: z.string().optional().nullable(),
    locationId: z.string().min(1, "Location is required"),
    organizationId: z.string().min(1, "Organization is required"),
    feePaidBy: z.enum(["ATTENDEE", "ORGANIZER"]).optional(),
    taxPaidBy: z.enum(["ATTENDEE", "ORGANIZER"]).optional(),
    taxProvinceCode: z.string().optional().nullable(),
}).refine((data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end > start;
}, {
    message: "End date must be after start date",
    path: ["endDate"],
});

type EventFormValues = z.infer<typeof eventSchema>;

interface Event {
    id: string
    name: string
    slug: string
    eventType?: string
    startDate: string
    endDate: string
    timezone: string
    image?: string | null
    description?: string | null
    refundable?: boolean
    isFree?: boolean
    paymentGatewayId?: string | null
    youtubeVideoUrl?: string | null
    locationId: string
    organizationId: string
    faqItems?: FaqItem[] | null
    ticketTypes?: unknown | null
    status?: string
    ordersCloseAt?: string | null
    orderCount?: number
    feePaidBy?: string
    taxPaidBy?: string
    taxProvinceCode?: string | null
}

interface Location {
    id: string
    name: string
    status?: string
    seatingMap?: any[] | null
}

interface Organization {
    id: string
    name?: string
    email: string
}

export interface EventDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    event?: Event | null
    locations: Location[]
    organizations?: Organization[]
    onSuccess: () => void
    initialEventType?: "SEAT_SELECTION" | "TICKET_ONLY"
}

/**
 * Convert a UTC ISO datetime string to a datetime-local input value
 * displayed in the given event timezone.
 * e.g. "2026-04-01T18:00:00.000Z" + "America/Vancouver" → "2026-04-01T11:00"
 */
function utcToEventLocalDatetimeInput(utcIso: string, tz: string): string {
    try {
        const d = new Date(utcIso);
        // Format in the target tz using Intl, then convert to datetime-local format
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: tz,
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', hour12: false,
        }).formatToParts(d);
        const get = (t: string) => parts.find(p => p.type === t)?.value ?? '00';
        return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
    } catch {
        return '';
    }
}

/**
 * Convert a datetime-local input value (interpreted as being in the given event timezone)
 * back to a UTC ISO string for storage.
 * e.g. "2026-04-01T11:00" + "America/Vancouver" → "2026-04-01T18:00:00.000Z"
 */
function eventLocalDatetimeInputToUtc(localDatetime: string, tz: string): string {
    try {
        if (!localDatetime) return '';
        // Use Temporal-polyfill approach via Intl to get offset, then subtract
        // Simple approach: create a dummy date in UTC, measure the offset at that point
        const naive = new Date(localDatetime + ':00');
        // Get the UTC time that corresponds to localDatetime in tz
        // We iterate: find the UTC offset at the naive time, adjust, re-check once
        const getOffsetMs = (d: Date) => {
            const utcStr = d.toLocaleString('en-US', { timeZone: 'UTC' });
            const tzStr = d.toLocaleString('en-US', { timeZone: tz });
            return new Date(utcStr).getTime() - new Date(tzStr).getTime();
        };
        const offsetMs = getOffsetMs(naive);
        const approx = new Date(naive.getTime() + offsetMs);
        return approx.toISOString();
    } catch {
        return '';
    }
}

export default function EventDialog({
    open,
    onOpenChange,
    event,
    locations,
    organizations = [],
    onSuccess,
    initialEventType,
}: EventDialogProps) {
    const isEdit = !!event;
    const { data: session } = authClient.useSession();
    const isOrgUser = (session?.user as any)?.role === 'ORGANIZATION';

    const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
    const [ticketConfig, setTicketConfig] = useState<EventTicketConfig>({ version: 2, categories: [], ticketTypes: [] });
    const [ticketConstraints, setTicketConstraints] = useState<EventTicketConstraints | undefined>(undefined);
    const [venueSections, setVenueSections] = useState<{ name: string; color: string; price: number }[]>([]);
    // TICKET_ONLY flow: 'config' = configure tickets first, 'details' = event details form
    const [ticketStep, setTicketStep] = useState<'config' | 'details'>('config');
    // For edit mode: whether the ticket config section is expanded for editing
    const [ticketConfigEditing, setTicketConfigEditing] = useState(false);

    // ordersCloseAt stored as a datetime-local string in the EVENT's timezone for display
    const [ordersCloseAt, setOrdersCloseAt] = useState<string>('');

    const [gateways, setGateways] = useState<{ id: string; label: string; publishableKey: string; isDefault: boolean }[]>([]);
    const [gatewaysLoading, setGatewaysLoading] = useState(false);
    const [taxRates, setTaxRates] = useState<{ provinceCode: string; provinceName: string; totalRate: number }[]>([]);

    const [isPublishing, setIsPublishing] = useState(false);
    const publishAfterSaveRef = useRef(false);

    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
        onConfirm?: () => void
        action?: React.ReactNode
    }>({ open: false, type: "error", title: "", description: "" });

    const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<EventFormValues>({
        resolver: zodResolver(eventSchema),
        defaultValues: {
            timezone: "America/Vancouver",
            eventType: "SEAT_SELECTION",
            feePaidBy: "ATTENDEE",
            taxPaidBy: "ATTENDEE",
            taxProvinceCode: null,
        }
    });

    const eventTypeValue = watch("eventType");
    const startDateValue = watch("startDate");
    const endDateValue = watch("endDate");
    const timezoneValue = watch("timezone");
    const locationIdValue = watch("locationId");
    const organizationIdValue = watch("organizationId");
    const imageValue = watch("image");
    const descriptionValue = watch("description");
    const refundableValue = watch("refundable");
    const isFreeValue = watch("isFree");
    const paymentGatewayIdValue = watch("paymentGatewayId");
    const nameValue = watch("name");
    const feePaidByValue = watch("feePaidBy");
    const taxPaidByValue = watch("taxPaidBy");
    const taxProvinceCodeValue = watch("taxProvinceCode");

    // Compute selected location status for publish gate
    const selectedLocation = locations.find(l => l.id === locationIdValue) as any;
    const selectedLocationStatus = selectedLocation?.status || 'DRAFT';

    // Auto-generate slug when name changes, if not explicitly editing slug
    useEffect(() => {
        if (!isEdit && nameValue) {
            const generatedSlug = nameValue
                .toLowerCase()
                .trim()
                .replace(/[\s\W-]+/g, '-')
                .replace(/^-+|-+$/g, '');
            setValue("slug", generatedSlug, { shouldValidate: true });
        }
    }, [nameValue, isEdit, setValue]);

    // Auto-populate ordersCloseAt to 24h before startDate when empty
    useEffect(() => {
        if (!ordersCloseAt && startDateValue) {
            try {
                const tz = timezoneValue || 'America/Vancouver';
                const d = new Date(startDateValue);
                d.setHours(d.getHours() - 24);
                if (!isNaN(d.getTime())) {
                    setOrdersCloseAt(utcToEventLocalDatetimeInput(d.toISOString(), tz));
                }
            } catch (e) { }
        }
    }, [startDateValue, timezoneValue, ordersCloseAt]);

    const [lastResetKey, setLastResetKey] = useState<string | null>(null);

    const isLockedForEditing = useMemo(() => {
        if (!isEdit || !event?.startDate) return false;
        const now = new Date();
        const start = new Date(event.startDate);
        const limit = new Date(start);
        limit.setDate(limit.getDate() - 7);
        return now > limit;
    }, [isEdit, event?.startDate]);

    useEffect(() => {
        const currentKey = open ? `${open}-${event?.id || 'new'}` : null;

        if (open && currentKey !== lastResetKey) {
            const defaultOrgId = isOrgUser
                ? (session?.user?.id as string)
                : (event?.organizationId || organizations[0]?.id || "");

            if (event) {
                reset({
                    eventType: (event.eventType as any) || "SEAT_SELECTION",
                    name: event.name,
                    slug: event.slug || "",
                    startDate: utcToEventLocalDatetimeInput(event.startDate, event.timezone || "America/Vancouver"),
                    endDate: utcToEventLocalDatetimeInput(event.endDate || event.startDate, event.timezone || "America/Vancouver"),
                    timezone: event.timezone || "America/Vancouver",
                    image: event.image || null,
                    description: event.description || "",
                    refundable: !!event.refundable,
                    isFree: event.isFree ?? false,
                    paymentGatewayId: event.paymentGatewayId ?? null,
                    youtubeVideoUrl: event.youtubeVideoUrl || null,
                    locationId: event.locationId,
                    organizationId: event.organizationId || defaultOrgId,
                    feePaidBy: (event.feePaidBy as any) ?? "ATTENDEE",
                    taxPaidBy: (event.taxPaidBy as any) ?? "ATTENDEE",
                    taxProvinceCode: event.taxProvinceCode ?? null,
                });
                setFaqItems(Array.isArray(event.faqItems) ? event.faqItems : []);
                setTicketConfig(normaliseTicketConfig(event.ticketTypes));
                setTicketStep('details');
                setTicketConfigEditing(false);
                // Populate ordersCloseAt: convert the stored UTC value to the event's local tz for display
                if (event.ordersCloseAt) {
                    setOrdersCloseAt(utcToEventLocalDatetimeInput(event.ordersCloseAt, event.timezone || 'America/Vancouver'));
                } else {
                    setOrdersCloseAt('');
                }
                // Fetch order constraints for TICKET_ONLY events so prices/types can be protected
                if ((event.eventType || 'SEAT_SELECTION') === 'TICKET_ONLY') {
                    fetch(`/api/events/${event.id}/constraints`)
                        .then(r => r.ok ? r.json() : null)
                        .then(data => { if (data) setTicketConstraints(data); })
                        .catch(() => { });
                } else {
                    setTicketConstraints(undefined);
                }
            } else {
                reset({
                    eventType: initialEventType || "SEAT_SELECTION",
                    name: "",
                    slug: "",
                    startDate: "",
                    endDate: "",
                    timezone: "America/Vancouver",
                    image: null,
                    description: "",
                    refundable: false,
                    isFree: false,
                    paymentGatewayId: null,
                    youtubeVideoUrl: null,
                    locationId: locations.find(loc => {
                        const hasMap = Array.isArray(loc.seatingMap) ? loc.seatingMap.length > 0 : !!loc.seatingMap;
                        return initialEventType === 'TICKET_ONLY' ? !hasMap : hasMap;
                    })?.id || "",
                    organizationId: defaultOrgId,
                    feePaidBy: "ATTENDEE",
                    taxPaidBy: "ATTENDEE",
                    taxProvinceCode: null,
                });
                setFaqItems([]);
                setTicketConstraints(undefined);
                setOrdersCloseAt('');
                setTicketConfig(
                    (initialEventType || "SEAT_SELECTION") === "TICKET_ONLY"
                        ? { version: 2, categories: [], ticketTypes: [{ name: "Regular", maxTickets: 100, description: "", basePrice: 0, prices: {}, disabledCategories: [] }] }
                        : { version: 2, categories: [], ticketTypes: [] }
                );
                setTicketStep('config');
                setTicketConfigEditing(false);
            }
            setLastResetKey(currentKey);
        } else if (!open && lastResetKey !== null) {
            setLastResetKey(null);
        }
    }, [open, event, reset, locations, organizations, isOrgUser, session, lastResetKey]);

    // Fetch payment gateways for the selected/current organization
    useEffect(() => {
        if (!open) return;
        const orgId = isOrgUser ? session?.user?.id : organizationIdValue;
        if (!orgId) { setGateways([]); return; }
        setGatewaysLoading(true);
        fetch(`/api/organizations/${orgId}/gateways`)
            .then(r => r.ok ? r.json() : [])
            .then((gws: any[]) => {
                setGateways(gws);
                // Auto-select default if no gateway is set yet
                if (!paymentGatewayIdValue) {
                    const def = gws.find(g => g.isDefault);
                    if (def) setValue('paymentGatewayId', def.id);
                }
            })
            .catch(() => setGateways([]))
            .finally(() => setGatewaysLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, organizationIdValue, isOrgUser, session?.user?.id]);

    // Fetch tax rates once when dialog opens
    useEffect(() => {
        if (!open || taxRates.length > 0) return;
        fetch('/api/admin/tax-rates')
            .then(r => r.ok ? r.json() : [])
            .then((data: any[]) => setTaxRates(data.map(r => ({ provinceCode: r.provinceCode, provinceName: r.provinceName, totalRate: r.totalRate }))))
            .catch(() => { });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Fetch venue sections whenever the selected location changes (for SEAT_SELECTION pricing grid)
    useEffect(() => {
        if (!locationIdValue) { setVenueSections([]); return; }
        fetch(`/api/locations/${locationIdValue}`)
            .then(r => r.ok ? r.json() : null)
            .then(data => {
                if (data?.sections && Array.isArray(data.sections)) {
                    setVenueSections(data.sections.map((s: any) => ({ name: s.name, color: s.color, price: s.price ?? 0 })));
                }
            })
            .catch(() => { });
    }, [locationIdValue]);


    const onSubmit = async (data: EventFormValues) => {
        // Check for date changes if event has orders
        const ordersCount = event?.orderCount ?? 0;
        const currentStartLocal = event ? utcToEventLocalDatetimeInput(event.startDate, event.timezone) : '';
        const currentEndLocal = event ? utcToEventLocalDatetimeInput(event.endDate, event.timezone) : '';
        
        const dateChanged = isEdit && (data.startDate !== currentStartLocal || data.endDate !== currentEndLocal);

        if (dateChanged && ordersCount > 0) {
            setStatusConfig({
                open: true,
                type: 'confirm',
                title: 'Confirm Schedule Change',
                description: `This event has ${ordersCount} existing order(s). Saving this change will automatically notify all ticket holders via email. Do you want to proceed?`,
                onConfirm: () => performSubmit(data),
            });
            return;
        }

        await performSubmit(data);
    };

    const performSubmit = async (data: EventFormValues) => {
        try {
            // Client-side price floor validation for TICKET_ONLY events
            if (data.eventType === 'TICKET_ONLY' && ticketConstraints) {
                for (const tt of ticketConfig.ticketTypes || []) {
                    const constraint = ticketConstraints.lockedTicketTypes?.[tt.name];
                    if (!constraint) continue;
                    if (ticketConfig.categories.length === 0) {
                        // Base price check
                        if ((tt.basePrice ?? 0) < constraint.minBasePrice) {
                            setStatusConfig({
                                open: true, type: 'error',
                                title: 'Price Reduction Not Allowed',
                                description: `"${tt.name}" price cannot be reduced below $${constraint.minBasePrice} — customers have already paid this amount.`,
                            });
                            return;
                        }
                    } else {
                        // Per-category price check
                        for (const [catLabel, minCatPrice] of Object.entries(constraint.minCatPrices)) {
                            const newCatPrice = tt.prices?.[catLabel] ?? 0;
                            if (newCatPrice < minCatPrice) {
                                setStatusConfig({
                                    open: true, type: 'error',
                                    title: 'Price Reduction Not Allowed',
                                    description: `"${tt.name} — ${catLabel}" price cannot be reduced below $${minCatPrice} — customers have already paid this amount.`,
                                });
                                return;
                            }
                        }
                    }
                }
            }

            if (!ordersCloseAt) {
                setStatusConfig({
                    open: true, type: 'error',
                    title: 'Missing Required Field',
                    description: 'Order Cutoff Time is mandatory.',
                });
                return;
            }

            const url = isEdit ? `/api/events/${event?.id}` : '/api/events';
            const method = isEdit ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...data,
                    faqItems,
                    ticketTypes: ticketConfig,
                    isFree: data.isFree ?? false,
                    feePaidBy: data.feePaidBy ?? 'ATTENDEE',
                    taxPaidBy: data.taxPaidBy ?? 'ATTENDEE',
                    taxProvinceCode: data.taxProvinceCode || null,
                    // Convert ordersCloseAt from event-tz datetime-local string back to UTC ISO
                    ordersCloseAt: eventLocalDatetimeInputToUtc(ordersCloseAt, data.timezone || timezoneValue || 'America/Vancouver'),
                }),
            });

            if (response.ok) {
                const saved = await response.json();
                if (publishAfterSaveRef.current) {
                    publishAfterSaveRef.current = false;
                    setIsPublishing(true);
                    try {
                        const pubRes = await fetch(`/api/events/${saved.id}/publish`, { method: 'POST' });
                        if (!pubRes.ok) {
                            const err = await pubRes.json();
                            setStatusConfig({
                                open: true,
                                type: "error",
                                title: "Publish Failed",
                                description: err.error || "Failed to publish event."
                            });
                            setIsPublishing(false);
                            onSuccess();
                            onOpenChange(false);
                            return;
                        }
                    } finally {
                        setIsPublishing(false);
                    }
                }
                onSuccess();
                onOpenChange(false);
            } else {
                const err = await response.json();
                setStatusConfig({
                    open: true,
                    type: "error",
                    title: "Save Failed",
                    description: err.error || 'Failed to save event information.'
                });
            }
        } catch (error) {
            console.error(error);
            setStatusConfig({
                open: true,
                type: "error",
                title: "Error",
                description: 'An unexpected error occurred while saving.'
            });
        }
    };

    const handlePublishClick = () => {
        publishAfterSaveRef.current = true;
        handleSubmit(onSubmit)();
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent onOpenChange={onOpenChange} className="sm:max-w-4xl p-0 border-neutral-800 bg-neutral-950">
                    <DialogHeader className="p-6 pb-0 pr-16">
                        <div className="flex items-center gap-2 flex-wrap">
                            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                                {isEdit ? 'Edit Event Details' : 'Create New Event'}
                            </DialogTitle>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${eventTypeValue === 'TICKET_ONLY'
                                ? 'bg-violet-500/10 border-violet-500/20 text-violet-400'
                                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                }`}>
                                {eventTypeValue === 'TICKET_ONLY' ? <Ticket size={10} /> : <LayoutGrid size={10} />}
                                {eventTypeValue === 'TICKET_ONLY' ? 'Tickets Only' : 'Seat Selection'}
                            </span>
                            {isEdit && event?.status === 'PUBLISHED' && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                                    <Globe size={9} /> Published
                                </span>
                            )}
                            {isEdit && event?.status === 'PENDING_REVIEW' && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-400">
                                    <Globe size={9} /> Pending Review
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-400 mt-1">
                            {isEdit ? 'Update details for this event.' : (
                                eventTypeValue === 'TICKET_ONLY' && ticketStep === 'config'
                                    ? 'Step 1 of 2 — Configure your ticket types and categories.'
                                    : 'Fill in the information below to create a new ticketing event.'
                            )}
                        </p>
                    </DialogHeader>

                    {isEdit && event?.status === 'PUBLISHED' && (
                        <div className="mx-6 mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2">
                            <Globe size={14} className="text-emerald-400 shrink-0" />
                            <p className="text-xs text-emerald-400 font-bold">This event is published and live. Changes will save but the event cannot be unpublished.</p>
                        </div>
                    )}
                    {isEdit && event?.status === 'PENDING_REVIEW' && (
                        <div className="mx-6 mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2">
                            <Globe size={14} className="text-amber-400 shrink-0" />
                            <p className="text-xs text-amber-400 font-bold">This event has been submitted for review and is awaiting admin approval.</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">

                        {/* ── TICKET_ONLY step 1: configure ticket types ── */}
                        {eventTypeValue === 'TICKET_ONLY' && !isEdit && ticketStep === 'config' && (
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400 ml-1">Ticket Types &amp; Categories</span>
                                        <div className="flex-1 h-px bg-white/5" />
                                    </div>
                                    <p className="text-xs text-gray-500 ml-1">Define shared categories (Adult, Child…) and per-type pricing. You can always edit this later.</p>
                                    <EventTicketTypesEditor value={ticketConfig} onChange={setTicketConfig} constraints={ticketConstraints} />
                                    {(ticketConfig.ticketTypes || []).length === 0 && (
                                        <p className="text-[11px] text-amber-400/80 font-bold ml-1">⚠ Add at least one ticket type before proceeding.</p>
                                    )}
                                    {(ticketConfig.ticketTypes || []).length > 0 && (ticketConfig.ticketTypes || []).some(t => !t.name.trim()) && (
                                        <p className="text-[11px] text-red-400/80 font-bold ml-1">⚠ All ticket types must have a name.</p>
                                    )}
                                </div>
                                <DialogFooter className="pt-4 border-t border-neutral-800">
                                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="mr-auto h-11 px-6 rounded-xl hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors font-bold">
                                        Cancel
                                    </Button>
                                    <Button
                                        type="button"
                                        onClick={() => setTicketStep('details')}
                                        disabled={
                                            (ticketConfig.ticketTypes || []).length === 0 ||
                                            (ticketConfig.ticketTypes || []).some(t => !t.name.trim())
                                        }
                                        title={
                                            (ticketConfig.ticketTypes || []).length === 0 ? "Add at least one ticket type to continue" :
                                                (ticketConfig.ticketTypes || []).some(t => !t.name.trim()) ? "All ticket types must have a name" : undefined
                                        }
                                        className="h-11 px-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold transition-all gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Proceed to Event Details <ChevronRight size={16} />
                                    </Button>
                                </DialogFooter>
                            </div>
                        )}

                        {/* ── Event details form (SEAT_SELECTION always, TICKET_ONLY after step 1) ── */}
                        {(eventTypeValue !== 'TICKET_ONLY' || isEdit || ticketStep === 'details') && (
                            <div className="space-y-4">

                                {/* ── TICKET_ONLY: collapsible ticket config section ── */}
                                {eventTypeValue === 'TICKET_ONLY' && (
                                    <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.04] overflow-hidden">
                                        <button
                                            type="button"
                                            onClick={() => setTicketConfigEditing(v => !v)}
                                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-violet-500/[0.04] transition-colors"
                                        >
                                            <div className="flex items-center gap-2">
                                                <Ticket size={14} className="text-violet-400" />
                                                <span className="text-[11px] font-black uppercase tracking-widest text-violet-400">Ticket Types &amp; Categories</span>
                                                <span className="text-[10px] text-gray-600 normal-case tracking-normal font-normal">
                                                    — {(ticketConfig.ticketTypes || []).length} type{(ticketConfig.ticketTypes || []).length !== 1 ? 's' : ''}
                                                    {ticketConfig.categories.length > 0 && `, ${ticketConfig.categories.length} categor${ticketConfig.categories.length !== 1 ? 'ies' : 'y'}`}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                                                    {ticketConfigEditing ? 'Collapse' : 'Edit'}
                                                </span>
                                                {ticketConfigEditing ? <ChevronDown size={14} className="text-gray-500" /> : <Pencil size={12} className="text-gray-500" />}
                                            </div>
                                        </button>
                                        {ticketConfigEditing && (
                                            <div className="px-4 pb-4 space-y-3 border-t border-violet-500/10">
                                                <EventTicketTypesEditor value={ticketConfig} onChange={setTicketConfig} constraints={ticketConstraints} />
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() => setTicketConfigEditing(false)}
                                                    className="w-full h-9 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-black uppercase tracking-widest"
                                                >
                                                    Confirm Changes
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* ── Event Poster ── */}
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500 ml-1">Event Poster</Label>
                                    <CloudinaryUpload
                                        value={imageValue || undefined}
                                        onChange={(url) => setValue("image", url, { shouldValidate: true })}
                                        onRemove={() => setValue("image", null, { shouldValidate: true })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-sm font-medium text-gray-300 ml-1">Event Name</Label>
                                    <Input
                                        id="name"
                                        placeholder="Summer Music Festival"
                                        className="h-11 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20"
                                        {...register("name")}
                                    />
                                    {errors.name && <p className="text-red-500 text-xs mt-1 ml-1">{errors.name.message}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="slug" className="text-sm font-medium text-gray-300 ml-1">URL Slug</Label>
                                    <Input
                                        id="slug"
                                        placeholder="summer-music-festival"
                                        className="h-11 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 font-mono text-sm"
                                        {...register("slug")}
                                    />
                                    {errors.slug && <p className="text-red-500 text-xs mt-1 ml-1">{errors.slug.message}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="youtubeVideoUrl" className="text-sm font-medium text-gray-300 ml-1">YouTube Video Link (Optional)</Label>
                                    <Input
                                        id="youtubeVideoUrl"
                                        placeholder="https://www.youtube.com/watch?v=..."
                                        className="h-11 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20"
                                        {...register("youtubeVideoUrl")}
                                    />
                                    {errors.youtubeVideoUrl && <p className="text-red-500 text-xs mt-1 ml-1">{errors.youtubeVideoUrl.message}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-gray-300 ml-1">Event Description</Label>
                                    <RichTextEditor
                                        id={event?.id || 'new'}
                                        value={descriptionValue || ""}
                                        onChange={(val) => setValue("description", val, { shouldValidate: true })}
                                        placeholder="Tell people more about your event..."
                                    />
                                    {errors.description && <p className="text-red-500 text-xs mt-1 ml-1">{errors.description.message}</p>}
                                </div>

                                <div className="flex items-center gap-3 p-4 bg-neutral-900/50 border border-neutral-800 rounded-2xl group hover:border-emerald-500/30 transition-colors cursor-pointer" onClick={() => setValue("refundable", !refundableValue, { shouldValidate: true })}>
                                    <div className="relative flex items-center">
                                        <input
                                            type="checkbox"
                                            id="refundable-dialog"
                                            checked={!!refundableValue}
                                            onChange={(e) => setValue("refundable", e.target.checked, { shouldValidate: true })}
                                            className="w-5 h-5 rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-emerald-500/20 transition-all cursor-pointer accent-emerald-500"
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    </div>
                                    <div className="flex flex-col">
                                        <Label htmlFor="refundable-dialog" className="text-sm font-bold text-gray-200 cursor-pointer select-none">
                                            Refundable Tickets
                                        </Label>
                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black leading-none mt-1">
                                            Allow refunds up to 24h before
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 p-4 bg-neutral-900/50 border border-neutral-800 rounded-2xl group hover:border-emerald-500/30 transition-colors cursor-pointer" onClick={() => setValue("isFree", !isFreeValue, { shouldValidate: true })}>
                                    <input
                                        type="checkbox"
                                        id="is-free-dialog"
                                        checked={!!isFreeValue}
                                        onChange={e => setValue("isFree", e.target.checked)}
                                        className="w-5 h-5 rounded border-neutral-700 bg-neutral-800 text-emerald-500 accent-emerald-500 cursor-pointer"
                                        onClick={e => e.stopPropagation()}
                                    />
                                    <div className="flex flex-col">
                                        <Label htmlFor="is-free-dialog" className="text-sm font-bold text-gray-200 cursor-pointer select-none">
                                            Free Event
                                        </Label>
                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black leading-none mt-1">
                                            No payment required — OTP verification only
                                        </p>
                                    </div>
                                </div>

                                {/* ── Platform Fee & Tax settings (paid events only) ── */}
                                {!isFreeValue && (
                                    <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 overflow-hidden">
                                        <div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-800">
                                            <Receipt size={13} className="text-emerald-400" />
                                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Fees &amp; Tax</span>
                                        </div>
                                        <div className="p-4 space-y-4">
                                            {/* Platform fee */}
                                            <div>
                                                <p className="text-xs font-bold text-gray-300 mb-2">
                                                    Platform Fee
                                                    <span className="ml-2 text-[10px] font-normal text-gray-500">
                                                        ({eventTypeValue === 'SEAT_SELECTION' ? '$0.85' : '$0.75'} per ticket)
                                                    </span>
                                                </p>
                                                <div className="flex gap-2">
                                                    {(['ATTENDEE', 'ORGANIZER'] as const).map(opt => (
                                                        <button
                                                            key={opt}
                                                            type="button"
                                                            onClick={() => setValue('feePaidBy', opt)}
                                                            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all border ${
                                                                feePaidByValue === opt
                                                                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                                                                    : 'bg-neutral-800 border-neutral-700 text-gray-400 hover:border-neutral-600'
                                                            }`}
                                                        >
                                                            {opt === 'ATTENDEE' ? 'Paid by Attendee' : 'Included in Price'}
                                                        </button>
                                                    ))}
                                                </div>
                                                <p className="text-[10px] text-gray-600 mt-1.5">
                                                    {feePaidByValue === 'ATTENDEE'
                                                        ? 'Platform fee is added on top of the ticket price at checkout.'
                                                        : 'Platform fee is absorbed by you — attendee pays ticket price only.'}
                                                </p>
                                            </div>

                                            {/* Tax */}
                                            <div>
                                                <p className="text-xs font-bold text-gray-300 mb-2">Tax</p>
                                                <div className="flex gap-2 mb-2">
                                                    {(['ATTENDEE', 'ORGANIZER'] as const).map(opt => (
                                                        <button
                                                            key={opt}
                                                            type="button"
                                                            onClick={() => setValue('taxPaidBy', opt)}
                                                            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all border ${
                                                                taxPaidByValue === opt
                                                                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                                                                    : 'bg-neutral-800 border-neutral-700 text-gray-400 hover:border-neutral-600'
                                                            }`}
                                                        >
                                                            {opt === 'ATTENDEE' ? 'Paid by Attendee' : 'Included in Price'}
                                                        </button>
                                                    ))}
                                                </div>
                                                {taxPaidByValue === 'ATTENDEE' && (
                                                    <div className="space-y-1">
                                                        <Label className="text-xs text-gray-400">Province / Tax Rate</Label>
                                                        <select
                                                            value={taxProvinceCodeValue ?? ''}
                                                            onChange={e => setValue('taxProvinceCode', e.target.value || null)}
                                                            className="w-full h-10 bg-neutral-800 border border-neutral-700 text-white text-sm rounded-xl px-3 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20"
                                                        >
                                                            <option value="">No tax</option>
                                                            {taxRates.map(r => (
                                                                <option key={r.provinceCode} value={r.provinceCode}>
                                                                    {r.provinceName} ({r.totalRate}%)
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <p className="text-[10px] text-gray-600">
                                                            Tax is applied to (subtotal + platform fee). Leave blank for no tax.
                                                        </p>
                                                    </div>
                                                )}
                                                {taxPaidByValue === 'ORGANIZER' && (
                                                    <p className="text-[10px] text-gray-600">
                                                        Tax is absorbed by you — attendee pays ticket price only.
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {!isFreeValue && (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <CreditCard size={13} className="text-gray-400" />
                                            <Label className="text-sm font-medium text-gray-300">Payment Gateway</Label>
                                        </div>
                                        {gatewaysLoading ? (
                                            <div className="flex items-center gap-2 h-11 px-3 rounded-xl border border-neutral-800 bg-neutral-900/50 text-gray-500 text-sm">
                                                <Loader2 size={13} className="animate-spin" />
                                                <span>Loading gateways…</span>
                                            </div>
                                        ) : gateways.length === 0 ? (
                                            <div className="flex items-start gap-3 p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06]">
                                                <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                                                <p className="text-xs text-amber-400 leading-relaxed">
                                                    No payment gateway configured. <a href="/admin/profile#payment-gateway" target="_blank" className="underline font-bold hover:text-amber-300">Add one in your profile →</a>
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="space-y-1.5">
                                                {gateways.map(gw => (
                                                    <button
                                                        key={gw.id}
                                                        type="button"
                                                        onClick={() => setValue('paymentGatewayId', gw.id)}
                                                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                                                            paymentGatewayIdValue === gw.id
                                                                ? 'border-emerald-500/50 bg-emerald-500/[0.08] ring-1 ring-emerald-500/30'
                                                                : 'border-neutral-800 bg-neutral-900/50 hover:border-neutral-700'
                                                        }`}
                                                    >
                                                        <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentGatewayIdValue === gw.id ? 'border-emerald-400' : 'border-neutral-600'}`}>
                                                            {paymentGatewayIdValue === gw.id && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-sm font-bold text-white">{gw.label}</span>
                                                                {gw.isDefault && (
                                                                    <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">Default</span>
                                                                )}
                                                            </div>
                                                            <p className="text-[10px] text-gray-500 font-mono mt-0.5 truncate">{gw.publishableKey?.slice(0, 16)}…</p>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <DateTimePicker
                                            label="Start Date & Time"
                                            value={startDateValue}
                                            onChange={(val) => setValue("startDate", val, { shouldValidate: true })}
                                            error={errors.startDate?.message}
                                            disabled={isLockedForEditing}
                                        />
                                        {isLockedForEditing && (
                                            <p className="mt-1.5 text-[10px] font-bold text-amber-500/90 flex items-center gap-1.5 bg-amber-500/5 px-2.5 py-1.5 rounded-md border border-amber-500/10">
                                                <AlertTriangle size={12} className="shrink-0" />
                                                Locked (event starts in &lt; 7 days)
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <DateTimePicker
                                            label="End Date & Time"
                                            value={endDateValue}
                                            onChange={(val) => setValue("endDate", val, { shouldValidate: true })}
                                            error={errors.endDate?.message}
                                            disabled={isLockedForEditing}
                                        />
                                        {isLockedForEditing && (
                                            <p className="mt-1.5 text-[10px] font-bold text-amber-500/90 flex items-center gap-1.5 bg-amber-500/5 px-2.5 py-1.5 rounded-md border border-amber-500/10">
                                                <AlertTriangle size={12} className="shrink-0" />
                                                Locked for upcoming events
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="timezone" className="text-sm font-medium text-gray-300 ml-1">Timezone</Label>
                                    <Select
                                        value={timezoneValue}
                                        onValueChange={(val) => setValue("timezone", val)}
                                        placeholder="Select timezone"
                                        options={CANADIAN_TIMEZONES}
                                        className="h-11"
                                        searchable
                                    />
                                    {errors.timezone && <p className="text-red-500 text-xs mt-1 ml-1">{errors.timezone.message}</p>}
                                </div>

                                {/* Orders Close At */}
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center mb-1">
                                        <Label htmlFor="ordersCloseAt" className="text-sm font-medium text-gray-300">
                                            Order Cutoff Time <span className="text-rose-500">*</span>
                                            <span className="ml-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
                                                (in event timezone)
                                            </span>
                                        </Label>
                                        {startDateValue && timezoneValue && (
                                            <button
                                                type="button"
                                                className="text-[10px] font-black uppercase tracking-widest text-emerald-400 hover:text-emerald-300 transition-colors"
                                                onClick={() => {
                                                    // Set to 48 hrs before startDate, in the event's timezone
                                                    try {
                                                        const startUtc = new Date(startDateValue);
                                                        const cutoffUtc = new Date(startUtc.getTime() - 48 * 60 * 60 * 1000);
                                                        setOrdersCloseAt(utcToEventLocalDatetimeInput(cutoffUtc.toISOString(), timezoneValue));
                                                    } catch { /* ignore */ }
                                                }}
                                            >
                                                Set to 48h before start
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        id="ordersCloseAt"
                                        type="datetime-local"
                                        value={ordersCloseAt}
                                        onChange={e => setOrdersCloseAt(e.target.value)}
                                        className="w-full h-11 bg-neutral-900 border border-neutral-800 rounded-xl px-4 text-sm text-white focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all [color-scheme:dark]"
                                    />
                                    <p className="text-[10px] text-gray-500 ml-1">
                                        New ticket purchases will be blocked after this date/time (based on event timezone: {timezoneValue || 'America/Vancouver'}). Leave blank for no automatic cutoff.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="locationId" className="text-sm font-medium text-gray-300 ml-1">
                                        Location / Venue
                                        {eventTypeValue === 'TICKET_ONLY' && (
                                            <span className="ml-2 text-[10px] font-black uppercase tracking-widest text-gray-500">(used for address only)</span>
                                        )}
                                    </Label>
                                    <Select
                                        value={locationIdValue}
                                        onValueChange={(val) => setValue("locationId", val)}
                                        placeholder="Select a venue"
                                        disabled={isEdit}
                                        options={locations.filter(loc => {
                                            const hasMap = Array.isArray(loc.seatingMap) ? loc.seatingMap.length > 0 : !!loc.seatingMap;
                                            return eventTypeValue === 'SEAT_SELECTION' ? hasMap : !hasMap;
                                        }).map(loc => ({ label: loc.name, value: loc.id }))}
                                        className="h-11"
                                    />
                                    {errors.locationId && <p className="text-red-500 text-xs mt-1 ml-1">{errors.locationId.message}</p>}
                                </div>

                                {/* Organization selector — only visible to admins/super admins */}
                                {!isOrgUser && (
                                    <div className="space-y-2">
                                        <Label htmlFor="organizationId" className="text-sm font-medium text-gray-300 ml-1">
                                            Organization <span className="text-red-400">*</span>
                                        </Label>
                                        <Select
                                            value={organizationIdValue}
                                            onValueChange={(val) => setValue("organizationId", val, { shouldValidate: true })}
                                            placeholder="Select an organization"
                                            options={organizations.map(org => ({ label: org.name || org.email, value: org.id }))}
                                            className="h-11"
                                        />
                                        {errors.organizationId && <p className="text-red-500 text-xs mt-1 ml-1">{errors.organizationId.message}</p>}
                                    </div>
                                )}

                                <div className="space-y-2 pt-2">
                                    <div className="flex items-center gap-3 mb-1">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500 ml-1">Event Info & FAQ</span>
                                        <div className="flex-1 h-px bg-white/5" />
                                    </div>
                                    <p className="text-xs text-gray-500 ml-1">Add Q&amp;A items that will be displayed on the event page.</p>
                                    <EventFaqEditor value={faqItems} onChange={setFaqItems} />
                                </div>
                            </div>
                        )} {/* end event details conditional */}

                        {(eventTypeValue !== 'TICKET_ONLY' || isEdit || ticketStep === 'details') && (
                            <DialogFooter className="pt-4 border-t border-neutral-800 flex-col-reverse sm:flex-row sm:flex-wrap gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => onOpenChange(false)}
                                    className="sm:mr-auto h-11 px-6 rounded-xl hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors font-bold"
                                >
                                    Cancel
                                </Button>
                                {event?.status !== 'PUBLISHED' && event?.status !== 'PENDING_REVIEW' && (
                                    selectedLocationStatus !== 'PUBLISHED' && eventTypeValue !== 'TICKET_ONLY' ? (
                                        <span title={isOrgUser ? "Publish the venue first before submitting this event for review" : "Publish the venue first before publishing this event"}>
                                            <Button
                                                type="button"
                                                disabled
                                                className="h-11 px-8 rounded-xl bg-emerald-600 text-white font-medium opacity-40 cursor-not-allowed"
                                            >
                                                <Globe size={14} className="mr-2" />
                                                {isOrgUser ? 'Submit for Review' : 'Publish'}
                                            </Button>
                                        </span>
                                    ) : (
                                        <Button
                                            type="button"
                                            onClick={handlePublishClick}
                                            disabled={isSubmitting || isPublishing}
                                            className="h-11 px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-all shadow-lg shadow-emerald-600/20"
                                        >
                                            {isPublishing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            <Globe size={14} className="mr-2" />
                                            {isOrgUser ? 'Submit for Review' : 'Publish'}
                                        </Button>
                                    )
                                )}
                                <Button
                                    type="submit"
                                    disabled={isSubmitting || isPublishing}
                                    className="h-11 px-8 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-medium transition-all"
                                >
                                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {isEdit ? 'Save Changes' : 'Create Draft'}
                                </Button>
                            </DialogFooter>
                        )} {/* end footer conditional */}
                    </form>
                </DialogContent>
            </Dialog>

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </>
    );
}
