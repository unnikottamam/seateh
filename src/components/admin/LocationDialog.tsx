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
import { Loader2, LayoutGrid, MapIcon, Trash2, X, Tag, Plus, AlertCircle, Ticket, Globe, Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import SeatingBuilder, { type Seat, type SeatingSection, type BookedSeat } from "./SeatingBuilder";
import { CategoriesEditor, type TicketCategory } from "./EventTicketTypesEditor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select } from "@/components/ui/select";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { NumericInput } from "@/components/ui/NumericInput";
import { ColorPicker } from "@/components/ui/ColorPicker";

const CANADIAN_PROVINCES = [
    { value: 'Alberta', label: 'Alberta' },
    { value: 'British Columbia', label: 'British Columbia' },
    { value: 'Manitoba', label: 'Manitoba' },
    { value: 'New Brunswick', label: 'New Brunswick' },
    { value: 'Newfoundland and Labrador', label: 'Newfoundland and Labrador' },
    { value: 'Nova Scotia', label: 'Nova Scotia' },
    { value: 'Northwest Territories', label: 'Northwest Territories' },
    { value: 'Nunavut', label: 'Nunavut' },
    { value: 'Ontario', label: 'Ontario' },
    { value: 'Prince Edward Island', label: 'Prince Edward Island' },
    { value: 'Quebec', label: 'Quebec' },
    { value: 'Saskatchewan', label: 'Saskatchewan' },
    { value: 'Yukon', label: 'Yukon' },
];

const CITIES_BY_PROVINCE: { province: string; cities: string[] }[] = [
    { province: 'Alberta', cities: ['Calgary', 'Edmonton', 'Red Deer', 'Lethbridge', 'St. Albert', 'Medicine Hat', 'Grande Prairie', 'Airdrie', 'Spruce Grove', 'Leduc'] },
    { province: 'British Columbia', cities: ['Vancouver', 'Surrey', 'Burnaby', 'Richmond', 'Kelowna', 'Abbotsford', 'Coquitlam', 'Victoria', 'Kamloops', 'Nanaimo', 'Langley', 'Chilliwack'] },
    { province: 'Manitoba', cities: ['Winnipeg', 'Brandon', 'Steinbach', 'Thompson', 'Portage la Prairie'] },
    { province: 'New Brunswick', cities: ['Moncton', 'Saint John', 'Fredericton', 'Dieppe', 'Riverview'] },
    { province: 'Newfoundland and Labrador', cities: ["St. John's", 'Corner Brook', 'Conception Bay South', 'Mount Pearl'] },
    { province: 'Nova Scotia', cities: ['Halifax', 'Dartmouth', 'Sydney', 'Truro', 'New Glasgow'] },
    { province: 'Northwest Territories', cities: ['Yellowknife', 'Hay River', 'Inuvik'] },
    { province: 'Nunavut', cities: ['Iqaluit', 'Rankin Inlet', 'Arviat'] },
    { province: 'Ontario', cities: ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton', 'London', 'Markham', 'Vaughan', 'Kitchener', 'Windsor', 'Richmond Hill', 'Oakville', 'Burlington', 'Greater Sudbury', 'Oshawa', 'Barrie', 'Thunder Bay', 'Waterloo', 'Cambridge', 'Guelph'] },
    { province: 'Prince Edward Island', cities: ['Charlottetown', 'Summerside', 'Stratford'] },
    { province: 'Quebec', cities: ['Montreal', 'Quebec City', 'Laval', 'Gatineau', 'Longueuil', 'Sherbrooke', 'Saguenay', 'Lévis', 'Trois-Rivières', 'Terrebonne', 'Repentigny', 'Brossard'] },
    { province: 'Saskatchewan', cities: ['Saskatoon', 'Regina', 'Prince Albert', 'Moose Jaw', 'Lloydminster'] },
    { province: 'Yukon', cities: ['Whitehorse', 'Dawson City', 'Watson Lake'] },
];

const KNOWN_CITIES = new Set(CITIES_BY_PROVINCE.flatMap(g => g.cities));

const CITY_OPTIONS = [
    ...CITIES_BY_PROVINCE.flatMap(group => [
        { label: group.province, value: `__group_${group.province}`, isGroup: true },
        ...group.cities.map(city => ({ label: city, value: city })),
    ]),
    { label: '✎ Enter custom city...', value: '__custom__' },
];

const locationSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    address: z.string().min(2, "Address is required"),
    city: z.string().min(1, "City is required"),
    province: z.string().min(1, "Province is required"),
    postCode: z.string().min(1, "Post code is required"),
    eventName: z.string().min(2, "Event name must be at least 2 characters"),
});

type LocationFormValues = z.infer<typeof locationSchema>;

interface Location {
    id: string
    name: string
    address: string
    city?: string | null
    province?: string | null
    postCode?: string | null
    eventName?: string
    rows: number
    cols: number
    seatingMap?: Seat[]
    sections?: SeatingSection[]
    ticketCategories?: TicketCategory[]
    status?: string
}

export interface LocationDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    location?: Location | null
    onSuccess: () => void
}

export default function LocationDialog({ open, onOpenChange, location, onSuccess }: LocationDialogProps) {
    const isEdit = !!location;
    const [venueType, setVenueType] = useState<"SEAT_SELECTION" | "TICKET_ONLY">("SEAT_SELECTION");
    const [venueTypePicked, setVenueTypePicked] = useState(false);
    const [seatingMap, setSeatingMap] = useState<Seat[]>([]);
    const [bookedSeats, setBookedSeats] = useState<BookedSeat[]>([]);
    const [lockedSections, setLockedSections] = useState<Record<string, { minPrice: number }>>({});
    const [lockedCategories, setLockedCategories] = useState<string[]>([]);
    const [lockedSectionCategories, setLockedSectionCategories] = useState<Record<string, Record<string, number>>>({});
    const [sections, setSections] = useState<SeatingSection[]>([
        { name: 'VIP', price: 100, color: '#f59e0b' },
        { name: 'Regular', price: 50, color: '#2563eb' }
    ]);
    const [categories, setCategories] = useState<TicketCategory[]>([]);
    const [activeTab, setActiveTab] = useState("general");
    const [customCityMode, setCustomCityMode] = useState(false);

    const [isPublishing, setIsPublishing] = useState(false);
    const publishAfterSaveRef = useRef(false);

    // Status Dialog State
    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
    }>({ open: false, type: "error", title: "", description: "" });

    const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm<LocationFormValues>({
        resolver: zodResolver(locationSchema) as any,
    });

    const provinceValue = watch("province");
    const cityValue = watch("city");

    useEffect(() => {
        if (open) {
            if (location) {
                // For editing: detect type from seatingMap presence, skip type picker
                const hasSeats = (location.seatingMap || []).length > 0;
                setVenueType(hasSeats ? "SEAT_SELECTION" : "TICKET_ONLY");
                setVenueTypePicked(true);
                const loadedCity = location.city || "";
                setCustomCityMode(!!loadedCity && !KNOWN_CITIES.has(loadedCity));
                reset({
                    name: location.name,
                    address: location.address || "",
                    city: loadedCity,
                    province: location.province || "",
                    postCode: location.postCode || "",
                    eventName: location.eventName || "",
                });
                setSeatingMap(location.seatingMap || []);
                setSections(location.sections || [
                    { name: 'VIP', price: 100, color: '#f59e0b' },
                    { name: 'Regular', price: 50, color: '#2563eb' }
                ]);
                setCategories(location.ticketCategories || []);
                // Fetch booked/locked seats + constraints so the builder and editors can lock them
                fetch(`/api/locations/${location.id}`)
                    .then(r => r.ok ? r.json() : { bookedSeats: [] })
                    .then(data => {
                        setBookedSeats(data.bookedSeats || []);
                        setLockedSections(data.lockedSections || {});
                        setLockedCategories(data.lockedCategories || []);
                        setLockedSectionCategories(data.lockedSectionCategories || {});
                    })
                    .catch(() => setBookedSeats([]));
            } else {
                setVenueTypePicked(false);
                setVenueType("SEAT_SELECTION");
                setCustomCityMode(false);
                reset({ name: "", address: "", city: "", province: "", postCode: "", eventName: "" });
                setSeatingMap([]);
                setBookedSeats([]);
                setLockedSections({});
                setLockedCategories([]);
                setLockedSectionCategories({});
                setSections([
                    { name: 'VIP', price: 100, color: '#f59e0b' },
                    { name: 'Regular', price: 50, color: '#2563eb' }
                ]);
                setCategories([]);
            }
            setActiveTab("general");
        }
    }, [open, location, reset]);

    const onSubmit = async (data: LocationFormValues) => {
        if (venueType === "SEAT_SELECTION" && seatingMap.length === 0) {
            setStatusConfig({
                open: true,
                type: "error",
                title: "Seating Layout Required",
                description: "Please set up your seating layout in the Seating Builder tab before saving.",
            });
            setActiveTab("builder");
            return;
        }

        const derivedRows = seatingMap.length > 0 ? Math.max(...seatingMap.map(s => s.row)) : 0;
        const derivedCols = seatingMap.length > 0 ? Math.max(...seatingMap.map(s => s.col)) : 0;

        try {
            const url = isEdit ? `/api/locations/${location?.id}` : '/api/locations';
            const method = isEdit ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...data,
                    rows: derivedRows,
                    cols: derivedCols,
                    seatingMap,
                    levels: seatingMap.length > 0 ? Array.from(new Set(seatingMap.map((s: Seat) => s.level || 'Main Floor'))) : [],
                    sections: venueType === "SEAT_SELECTION" ? sections : [],
                    ticketCategories: venueType === "SEAT_SELECTION" ? categories : [],
                }),
            });

            if (res.ok) {
                const saved = await res.json();
                if (publishAfterSaveRef.current) {
                    publishAfterSaveRef.current = false;
                    setIsPublishing(true);
                    try {
                        const pubRes = await fetch(`/api/locations/${saved.id}/publish`, { method: 'POST' });
                        if (!pubRes.ok) {
                            const err = await pubRes.json();
                            setStatusConfig({ open: true, type: "error", title: "Publish Failed", description: err.error || "Failed to publish venue." });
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
                const err = await res.json();
                const isConflict = res.status === 409;
                setStatusConfig({
                    open: true,
                    type: "error",
                    title: isConflict ? "Booked Seats Cannot Be Changed" : "Save Failed",
                    description: isConflict
                        ? `Some seats are already booked or locked by attendees and cannot be removed or retyped. Please keep those seats as-is.\n\n${err.error}`
                        : (err.error || 'Failed to save location'),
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

    const addSection = () => {
        setSections([...sections, { name: 'New Type', price: 30, color: '#6366f1' }]);
    };

    const updateSection = (index: number, field: keyof SeatingSection, value: string | number | boolean) => {
        const next = [...sections];
        next[index] = { ...next[index], [field]: value } as SeatingSection;
        setSections(next);
    };

    const removeSection = (index: number) => {
        if (sections.length <= 1) return;
        setSections(sections.filter((_, i) => i !== index));
    };

    // ── Category pricing helpers ──────────────────────────────────────────────
    const getCatEnabled = (secIdx: number, catLabel: string): boolean =>
        sections[secIdx]?.categoryPricing?.[catLabel]?.enabled ?? true;

    const getCatPrice = (secIdx: number, catLabel: string): number => {
        const cat = categories.find(c => c.label === catLabel);
        if (cat && !cat.requiresSeat) return 0; // no-seat categories are always free
        return sections[secIdx]?.categoryPricing?.[catLabel]?.price ?? sections[secIdx]?.price ?? 0;
    };

    const setCatEnabled = (secIdx: number, catLabel: string, enabled: boolean) => {
        const next = [...sections];
        const s = { ...next[secIdx] };
        s.categoryPricing = {
            ...s.categoryPricing,
            [catLabel]: { price: getCatPrice(secIdx, catLabel), enabled },
        };
        next[secIdx] = s;
        setSections(next);
    };

    const setCatPrice = (secIdx: number, catLabel: string, price: number) => {
        const next = [...sections];
        const s = { ...next[secIdx] };
        s.categoryPricing = {
            ...s.categoryPricing,
            [catLabel]: { enabled: getCatEnabled(secIdx, catLabel), price },
        };
        next[secIdx] = s;
        setSections(next);
    };

    const handlePublishClick = () => {
        publishAfterSaveRef.current = true;
        handleSubmit(onSubmit)();
    };

    // Venue type picker screen (shown for new venues before the form)
    if (!venueTypePicked) {
        return (
            <>
                <Dialog open={open} onOpenChange={onOpenChange}>
                    <DialogContent
                        onOpenChange={onOpenChange}
                        className="max-w-md border-neutral-800 bg-neutral-950 p-8"
                    >
                        <DialogHeader className="mb-6">
                            <DialogTitle className="text-2xl font-black tracking-tight text-white">Choose Venue Type</DialogTitle>
                            <p className="text-sm text-gray-500 mt-1">Select how this venue handles ticketing.</p>
                        </DialogHeader>
                        <div className="grid gap-3">
                            {[
                                {
                                    type: "SEAT_SELECTION" as const,
                                    label: "Seat Selection",
                                    description: "Full seating builder — attendees pick specific seats from an interactive map",
                                    icon: LayoutGrid,
                                    color: "emerald",
                                },
                                {
                                    type: "TICKET_ONLY" as const,
                                    label: "Tickets Only",
                                    description: "No seating map — just enter venue info and configure ticket types in the event",
                                    icon: Ticket,
                                    color: "violet",
                                },
                            ].map(({ type, label, description, icon: Icon, color }) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => {
                                        setVenueType(type);
                                        setVenueTypePicked(true);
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
                <StatusDialog
                    onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                    {...statusConfig}
                />
            </>
        );
    }

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent
                    onOpenChange={onOpenChange}
                    className={venueType === "TICKET_ONLY"
                        ? "sm:max-w-[720px] w-[95vw] max-h-[90vh] flex flex-col p-0 overflow-hidden border-neutral-800 bg-neutral-950"
                        : "sm:max-w-[1200px] w-[95vw] h-[95vh] flex flex-col p-0 overflow-hidden border-neutral-800 bg-neutral-950"
                    }
                >
                    <DialogHeader className="p-5 sm:p-8 pb-4 pr-16 shrink-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <DialogTitle className="text-3xl font-black tracking-tight bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent italic">
                                {isEdit ? 'CONFIGURE VENUE' : 'CREATE NEW VENUE'}
                            </DialogTitle>
                            {isEdit && location?.status === 'PUBLISHED' && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                                    <Globe size={9} /> Published
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-gray-600 mt-1 uppercase tracking-widest font-bold">
                            {venueType === "SEAT_SELECTION" ? "Seat Selection" : "Tickets Only"}
                        </p>
                    </DialogHeader>

                    {venueType === "TICKET_ONLY" ? (
                        // ── Simplified form for TICKET_ONLY ─────────────────────────────
                        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
                            <div className="space-y-3">
                                <Label htmlFor="name" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Venue Name <span className="text-red-400">*</span></Label>
                                <Input id="name" placeholder="The Grand SeatEh Hall" className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold" {...register("name")} />
                                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="eventName" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Event Name <span className="text-red-400">*</span></Label>
                                <Input id="eventName" placeholder="e.g. Summer Festival 2026" className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold" {...register("eventName")} />
                                {errors.eventName && <p className="text-red-500 text-xs mt-1">{errors.eventName.message}</p>}
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="address" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Address <span className="text-red-400">*</span></Label>
                                <Input id="address" placeholder="123 Ticket St" className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold" {...register("address")} />
                                {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address.message}</p>}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <Label className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">City <span className="text-red-400">*</span></Label>
                                    {customCityMode ? (
                                        <div className="flex items-center gap-2">
                                            <Input placeholder="Enter city name" value={cityValue || ''} onChange={(e) => setValue("city", e.target.value, { shouldValidate: true })} className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold" autoFocus />
                                            <button type="button" onClick={() => { setCustomCityMode(false); setValue("city", "", { shouldValidate: false }); }} className="shrink-0 text-gray-500 hover:text-white transition-colors"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <Select value={cityValue || ''} onValueChange={(val) => { if (val === '__custom__') { setCustomCityMode(true); setValue("city", "", { shouldValidate: false }); } else { setValue("city", val, { shouldValidate: true }); } }} placeholder="Select city" options={CITY_OPTIONS} className="h-14 text-base font-bold" searchable />
                                    )}
                                    {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city.message}</p>}
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Province <span className="text-red-400">*</span></Label>
                                    <Select value={provinceValue || ''} onValueChange={(val) => setValue("province", val, { shouldValidate: true })} placeholder="Select province" options={CANADIAN_PROVINCES} className="h-14 text-base font-bold" searchable />
                                    {errors.province && <p className="text-red-500 text-xs mt-1">{errors.province.message}</p>}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <Label htmlFor="postCode" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Post Code <span className="text-red-400">*</span></Label>
                                <Input id="postCode" placeholder="V6B 1A1" className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold uppercase" {...register("postCode")} />
                                {errors.postCode && <p className="text-red-500 text-xs mt-1">{errors.postCode.message}</p>}
                            </div>
                        </div>
                    ) : (

                        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
                            <div className="px-4 sm:px-8 border-b border-neutral-900 overflow-x-auto no-scrollbar shrink-0">
                                <TabsList className="bg-transparent gap-6 h-12 p-0 w-max min-w-full">
                                    <TabsTrigger value="general" className="data-[state=active]:bg-transparent data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-400 rounded-none h-full px-2 gap-2 shrink-0 font-bold uppercase tracking-tighter">
                                        <MapIcon size={16} /> General Info
                                    </TabsTrigger>
                                    <TabsTrigger value="builder" className="data-[state=active]:bg-transparent data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-400 rounded-none h-full px-2 gap-2 shrink-0 font-bold uppercase tracking-tighter">
                                        <LayoutGrid size={16} /> Seating Builder
                                    </TabsTrigger>
                                </TabsList>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 sm:p-8">
                                <TabsContent value="general" className="m-0 space-y-10 focus-visible:outline-none">
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                                        <div className="lg:col-span-2 space-y-8">
                                            <div className="space-y-3">
                                                <Label htmlFor="name" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Venue Name <span className="text-red-400">*</span></Label>
                                                <Input
                                                    id="name"
                                                    placeholder="The Grand SeatEh Hall"
                                                    className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold"
                                                    {...register("name")}
                                                />
                                                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                                            </div>

                                            <div className="space-y-3">
                                                <Label htmlFor="address" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Address <span className="text-red-400">*</span></Label>
                                                <Input
                                                    id="address"
                                                    placeholder="123 Ticket St"
                                                    className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold"
                                                    {...register("address")}
                                                />
                                                {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address.message}</p>}
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                                <div className="space-y-3">
                                                    <Label className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">City <span className="text-red-400">*</span></Label>
                                                    {customCityMode ? (
                                                        <div className="flex items-center gap-2">
                                                            <Input
                                                                placeholder="Enter city name"
                                                                value={cityValue || ''}
                                                                onChange={(e) => setValue("city", e.target.value, { shouldValidate: true })}
                                                                className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold"
                                                                autoFocus
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => { setCustomCityMode(false); setValue("city", "", { shouldValidate: false }); }}
                                                                className="shrink-0 text-gray-500 hover:text-white transition-colors"
                                                                title="Back to list"
                                                            >
                                                                <X size={18} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <Select
                                                            value={cityValue || ''}
                                                            onValueChange={(val) => {
                                                                if (val === '__custom__') {
                                                                    setCustomCityMode(true);
                                                                    setValue("city", "", { shouldValidate: false });
                                                                } else {
                                                                    setValue("city", val, { shouldValidate: true });
                                                                }
                                                            }}
                                                            placeholder="Select city"
                                                            options={CITY_OPTIONS}
                                                            className="h-14 text-base font-bold"
                                                            searchable
                                                        />
                                                    )}
                                                    {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city.message}</p>}
                                                </div>

                                                <div className="space-y-3">
                                                    <Label className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Province <span className="text-red-400">*</span></Label>
                                                    <Select
                                                        value={provinceValue || ''}
                                                        onValueChange={(val) => setValue("province", val, { shouldValidate: true })}
                                                        placeholder="Select province"
                                                        options={CANADIAN_PROVINCES}
                                                        className="h-14 text-base font-bold"
                                                        searchable
                                                    />
                                                    {errors.province && <p className="text-red-500 text-xs mt-1">{errors.province.message}</p>}
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <Label htmlFor="postCode" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Post Code <span className="text-red-400">*</span></Label>
                                                <Input
                                                    id="postCode"
                                                    placeholder="V6B 1A1"
                                                    className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold uppercase"
                                                    {...register("postCode")}
                                                />
                                                {errors.postCode && <p className="text-red-500 text-xs mt-1">{errors.postCode.message}</p>}
                                            </div>

                                            <div className="space-y-3">
                                                <Label htmlFor="eventName" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Event Name <span className="text-red-400">*</span></Label>
                                                <Input
                                                    id="eventName"
                                                    placeholder="e.g. Summer Festival 2026"
                                                    className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold"
                                                    {...register("eventName")}
                                                />
                                                {errors.eventName && <p className="text-red-500 text-xs mt-1">{errors.eventName.message}</p>}
                                            </div>

                                            {/* ── Seat Categories (optional) ── */}
                                            <div className="space-y-3">
                                                <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.04] p-4 space-y-3">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <Tag size={12} className="text-violet-400 shrink-0" />
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-violet-400">
                                                            Seat Categories
                                                        </span>
                                                        <span className="text-[10px] font-medium text-gray-500 normal-case tracking-normal">
                                                            — optional, shared across all seat types
                                                        </span>
                                                        <span className="ml-auto text-[9px] text-gray-600 italic">e.g. Adult, Child, Senior</span>
                                                    </div>
                                                    {categories.length === 0 && (
                                                        <p className="text-[10px] text-gray-600 px-0.5">
                                                            Add categories to enable different pricing per audience type and sequential seat picking during checkout.
                                                        </p>
                                                    )}
                                                    <CategoriesEditor categories={categories} onChange={setCategories} lockedLabels={lockedCategories} />
                                                </div>
                                            </div>

                                            {/* ── Seat Types & Pricing ── */}
                                            <div className="space-y-6">
                                                <div className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-neutral-900">
                                                    <Label className="text-xs font-black text-emerald-400 uppercase tracking-widest">Seat Types & Pricing</Label>
                                                    <Button type="button" size="sm" onClick={addSection} className="h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-[10px] font-black uppercase">
                                                        + Add Type
                                                    </Button>
                                                </div>

                                                <div className="space-y-3">
                                                    {sections.map((section, idx) => {
                                                        const sectionLock = lockedSections[section.name];
                                                        return (
                                                            <div key={idx} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl overflow-hidden transition-all hover:border-neutral-700 group">
                                                                {/* Main row */}
                                                                <div className="flex gap-4 p-4 items-end">
                                                                    <div className="flex-1 space-y-2">
                                                                        <Label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">Name</Label>
                                                                        <Input
                                                                            value={section.name}
                                                                            onChange={(e) => updateSection(idx, 'name', e.target.value)}
                                                                            className="h-10 bg-neutral-950 border-neutral-800 rounded-xl font-bold text-sm"
                                                                        />
                                                                    </div>
                                                                    {categories.length === 0 && (
                                                                        <div className="w-36 space-y-2">
                                                                            <Label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                                                                                Price ($)
                                                                                {sectionLock && (
                                                                                    <span className="ml-1 text-amber-400 normal-case font-normal">(min ${sectionLock.minPrice})</span>
                                                                                )}
                                                                            </Label>
                                                                            <NumericInput
                                                                                value={section.price}
                                                                                onChange={(val) => updateSection(idx, 'price', val)}
                                                                                min={sectionLock?.minPrice ?? 0}
                                                                                className="h-10 !bg-neutral-950"
                                                                            />
                                                                        </div>
                                                                    )}
                                                                    <div className="w-max space-y-2">
                                                                        <Label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">Color</Label>
                                                                        <ColorPicker
                                                                            value={section.color}
                                                                            onChange={(val) => updateSection(idx, 'color', val)}
                                                                            className="h-10 w-32"
                                                                        />
                                                                    </div>
                                                                    {sectionLock ? (
                                                                        <div className="h-10 w-10 flex items-center justify-center shrink-0" title="Cannot delete — has existing orders">
                                                                            <Lock size={14} className="text-amber-400" />
                                                                        </div>
                                                                    ) : (
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            onClick={() => removeSection(idx)}
                                                                            className="h-10 w-10 text-red-500/50 hover:text-red-500 hover:bg-red-500/10 rounded-xl shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </Button>
                                                                    )}
                                                                </div>

                                                                {/* Per-category pricing (only when categories defined) */}
                                                                {categories.length > 0 && (
                                                                    <div className="px-4 pb-4 space-y-2">
                                                                        <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">Pricing by Category</p>
                                                                        {categories.map((cat, ci) => {
                                                                            const enabled = getCatEnabled(idx, cat.label);
                                                                            return (
                                                                                <div key={ci} className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${enabled
                                                                                    ? 'border-neutral-700/60 bg-neutral-900/50'
                                                                                    : 'border-neutral-800/40 bg-neutral-900/20 opacity-50'
                                                                                    }`}>
                                                                                    <label className="flex items-center gap-2 cursor-pointer select-none min-w-0 flex-1">
                                                                                        <input
                                                                                            type="checkbox"
                                                                                            checked={enabled}
                                                                                            onChange={() => setCatEnabled(idx, cat.label, !enabled)}
                                                                                            className="w-3.5 h-3.5 rounded accent-emerald-500 shrink-0"
                                                                                        />
                                                                                        <span className="text-[11px] font-bold text-gray-300 truncate">{cat.label || <span className="opacity-40 italic">Unnamed</span>}</span>
                                                                                        {cat.ageHint && (
                                                                                            <span className="text-[10px] text-gray-600 truncate hidden sm:block">{cat.ageHint}</span>
                                                                                        )}
                                                                                    </label>
                                                                                    {!cat.requiresSeat ? (
                                                                                        <div className="flex items-center gap-2 shrink-0">
                                                                                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-400">No Seat</span>
                                                                                            <span className="text-[9px] font-black text-emerald-400">Free</span>
                                                                                        </div>
                                                                                    ) : enabled ? (
                                                                                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                                                                                            <NumericInput
                                                                                                value={getCatPrice(idx, cat.label)}
                                                                                                onChange={(val) => setCatPrice(idx, cat.label, val)}
                                                                                                min={lockedSectionCategories[section.name]?.[cat.label] ?? 0}
                                                                                                className="h-9 w-36"
                                                                                            />
                                                                                            {lockedSectionCategories[section.name]?.[cat.label] !== undefined && (
                                                                                                <span className="text-[9px] text-amber-400">min ${lockedSectionCategories[section.name][cat.label]}</span>
                                                                                            )}
                                                                                        </div>
                                                                                    ) : (
                                                                                        <span className="text-[9px] font-black uppercase tracking-wider text-red-500/60 shrink-0">Disabled</span>
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            {/* Summary stats */}
                                            <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 text-xs tracking-tight font-medium text-gray-400 space-y-2.5">
                                                <h4 className="text-emerald-400 font-black italic tracking-tighter text-sm uppercase mb-3">Venue Statistics</h4>
                                                <div className="flex justify-between items-center py-1.5 border-b border-emerald-500/10">
                                                    <span>ACTIVE SEATS:</span>
                                                    <span className={`font-black ${seatingMap.length > 0 ? 'text-white' : 'text-amber-400'}`}>{seatingMap.length}</span>
                                                </div>
                                                <div className="flex justify-between items-center py-1.5 border-b border-emerald-500/10">
                                                    <span>SEAT TYPES:</span>
                                                    <span className="text-white font-black">{sections.length}</span>
                                                </div>
                                                {seatingMap.length > 0 && (
                                                    <div className="flex justify-between items-center py-1.5">
                                                        <span>GRID SIZE:</span>
                                                        <span className="text-white font-black">
                                                            {Math.max(...seatingMap.map(s => s.row))} × {Math.max(...seatingMap.map(s => s.col))}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Per-level mini grid previews */}
                                            {seatingMap.length === 0 ? (
                                                <div className="flex flex-col items-center gap-3 p-6 rounded-2xl border border-dashed border-amber-500/30 bg-amber-500/[0.03]">
                                                    <AlertCircle size={20} className="text-amber-400" />
                                                    <div className="text-center">
                                                        <p className="text-[11px] font-black uppercase tracking-widest text-amber-400">No Seats Configured</p>
                                                        <p className="text-[10px] text-gray-600 mt-1">Go to the Seating Builder tab to design your venue layout.</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setActiveTab("builder")}
                                                        className="mt-1 text-[10px] font-black uppercase tracking-widest text-emerald-400 hover:text-emerald-300 transition-colors underline underline-offset-2"
                                                    >
                                                        Open Builder →
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Seating Layout</p>
                                                    {Array.from(new Set(seatingMap.map(s => s.level))).filter(Boolean).map(level => {
                                                        const levelSeats = seatingMap.filter(s => s.level === level);
                                                        const maxRow = Math.max(...levelSeats.map(s => s.row));
                                                        const maxCol = Math.max(...levelSeats.map(s => s.col));
                                                        return (
                                                            <div key={level} className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-3 space-y-2">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">{level}</span>
                                                                    <span className="text-[9px] text-gray-600">{levelSeats.length} seats · {maxRow}×{maxCol}</span>
                                                                </div>
                                                                <div
                                                                    className="grid gap-px w-fit"
                                                                    style={{ gridTemplateColumns: `repeat(${maxCol}, minmax(0, 1fr))` }}
                                                                >
                                                                    {Array.from({ length: maxRow }, (_, rIdx) =>
                                                                        Array.from({ length: maxCol }, (_, cIdx) => {
                                                                            const seat = levelSeats.find(s => s.row === rIdx + 1 && s.col === cIdx + 1);
                                                                            const sec = seat ? sections.find(s => s.name === seat.type) : null;
                                                                            return (
                                                                                <div
                                                                                    key={`${rIdx}-${cIdx}`}
                                                                                    className="w-2 h-2 rounded-[2px]"
                                                                                    style={{
                                                                                        backgroundColor: sec ? sec.color : 'transparent',
                                                                                        opacity: seat ? 0.85 : 0,
                                                                                    }}
                                                                                />
                                                                            );
                                                                        })
                                                                    ).flat()}
                                                                </div>
                                                                {/* Legend */}
                                                                <div className="flex flex-wrap gap-2 pt-1">
                                                                    {sections.filter(sec => levelSeats.some(s => s.type === sec.name)).map(sec => (
                                                                        <span key={sec.name} className="flex items-center gap-1 text-[9px] text-gray-500">
                                                                            <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: sec.color }} />
                                                                            {sec.name}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </TabsContent>

                                <TabsContent value="builder" className="m-0 focus-visible:outline-none">
                                    <SeatingBuilder
                                        seatingMap={seatingMap}
                                        onChange={setSeatingMap}
                                        sections={sections}
                                        bookedSeats={bookedSeats}
                                    />
                                </TabsContent>
                            </div>
                        </Tabs>

                    )} {/* end venueType === SEAT_SELECTION conditional */}

                    <DialogFooter className="p-4 sm:p-8 pt-4 border-t border-neutral-900 shrink-0 bg-black/40 flex-col-reverse sm:flex-row sm:flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            className="h-14 px-8 rounded-2xl hover:bg-neutral-900 text-gray-400 hover:text-white font-black uppercase tracking-widest text-xs transition-colors sm:mr-auto"
                        >
                            Cancel
                        </Button>
                        {location?.status !== 'PUBLISHED' && (
                            <Button
                                type="button"
                                onClick={() => handlePublishClick()}
                                disabled={isSubmitting || isPublishing || (venueType === "SEAT_SELECTION" && seatingMap.length === 0)}
                                className="w-full sm:w-auto h-14 px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-40"
                            >
                                {isPublishing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Publish
                            </Button>
                        )}
                        <Button
                            onClick={handleSubmit(onSubmit)}
                            disabled={isSubmitting || isPublishing || (venueType === "SEAT_SELECTION" && seatingMap.length === 0)}
                            title={venueType === "SEAT_SELECTION" && seatingMap.length === 0 ? "Set up seats in the Seating Builder first" : undefined}
                            className="w-full sm:w-auto h-14 px-8 rounded-2xl bg-neutral-700 hover:bg-neutral-600 text-white font-black uppercase tracking-widest text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isEdit ? 'SAVE DRAFT' : 'CREATE DRAFT'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </>
    );
}
