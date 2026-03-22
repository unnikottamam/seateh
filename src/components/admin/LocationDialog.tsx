"use client"

import { useForm, Controller } from "react-hook-form";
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
import { Loader2, LayoutGrid, FileSpreadsheet, MapIcon, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import SeatingBuilder, { type Seat, type SeatingSection, type BookedSeat } from "./SeatingBuilder";
import ExcelImport from "./ExcelImport";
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
    rows: z.coerce.number().min(1).max(50),
    cols: z.coerce.number().min(1).max(50),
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
}

export interface LocationDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    location?: Location | null
    onSuccess: () => void
}

export default function LocationDialog({ open, onOpenChange, location, onSuccess }: LocationDialogProps) {
    const isEdit = !!location;
    const [seatingMap, setSeatingMap] = useState<Seat[]>([]);
    const [bookedSeats, setBookedSeats] = useState<BookedSeat[]>([]);
    const [sections, setSections] = useState<SeatingSection[]>([
        { name: 'VIP', price: 100, color: '#f59e0b' },
        { name: 'Regular', price: 50, color: '#2563eb' }
    ]);
    const [activeTab, setActiveTab] = useState("general");
    const [customCityMode, setCustomCityMode] = useState(false);

    // Status Dialog State
    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
    }>({ open: false, type: "error", title: "", description: "" });

    const { register, handleSubmit, reset, watch, setValue, control, formState: { errors, isSubmitting } } = useForm<LocationFormValues>({
        resolver: zodResolver(locationSchema) as any,
    });

    const watchRows = watch("rows", 10);
    const watchCols = watch("cols", 15);
    const provinceValue = watch("province");
    const cityValue = watch("city");

    useEffect(() => {
        if (open) {
            if (location) {
                const loadedCity = location.city || "";
                setCustomCityMode(!!loadedCity && !KNOWN_CITIES.has(loadedCity));
                reset({
                    name: location.name,
                    address: location.address || "",
                    city: loadedCity,
                    province: location.province || "",
                    postCode: location.postCode || "",
                    eventName: location.eventName || "",
                    rows: location.rows,
                    cols: location.cols
                });
                setSeatingMap(location.seatingMap || []);
                setSections(location.sections || [
                    { name: 'VIP', price: 100, color: '#f59e0b' },
                    { name: 'Regular', price: 50, color: '#2563eb' }
                ]);
                // Fetch booked/locked seats so the builder can lock them
                fetch(`/api/locations/${location.id}`)
                    .then(r => r.ok ? r.json() : { bookedSeats: [] })
                    .then(data => setBookedSeats(data.bookedSeats || []))
                    .catch(() => setBookedSeats([]));
            } else {
                setCustomCityMode(false);
                reset({ name: "", address: "", city: "", province: "", postCode: "", eventName: "", rows: 10, cols: 15 });
                setSeatingMap([]);
                setBookedSeats([]);
                setSections([
                    { name: 'VIP', price: 100, color: '#f59e0b' },
                    { name: 'Regular', price: 50, color: '#2563eb' }
                ]);
            }
            setActiveTab("general");
        }
    }, [open, location, reset]);

    const onSubmit = async (data: LocationFormValues) => {
        try {
            const url = isEdit ? `/api/locations/${location?.id}` : '/api/locations';
            const method = isEdit ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...data,
                    seatingMap,
                    levels: Array.from(new Set(seatingMap.map((s: Seat) => s.level || 'Main Floor'))),
                    sections
                }),
            });

            if (res.ok) {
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

    const updateSection = (index: number, field: keyof SeatingSection, value: string | number) => {
        const next = [...sections];
        next[index] = { ...next[index], [field]: value } as SeatingSection;
        setSections(next);
    };

    const removeSection = (index: number) => {
        if (sections.length <= 1) return;
        setSections(sections.filter((_, i) => i !== index));
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent
                    onOpenChange={onOpenChange}
                    className="sm:max-w-[1200px] w-[95vw] h-[95vh] flex flex-col p-0 overflow-hidden border-neutral-800 bg-neutral-950"
                >
                    <DialogHeader className="p-8 pb-4 pr-12 shrink-0">
                        <DialogTitle className="text-3xl font-black tracking-tight bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent italic">
                            {isEdit ? 'CONFIGURE VENUE' : 'CREATE NEW VENUE'}
                        </DialogTitle>
                    </DialogHeader>

                    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
                        <div className="px-8 border-b border-neutral-900 overflow-x-auto no-scrollbar shrink-0">
                            <TabsList className="bg-transparent gap-6 h-12 p-0 w-max min-w-full">
                                <TabsTrigger value="general" className="data-[state=active]:bg-transparent data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-400 rounded-none h-full px-2 gap-2 shrink-0 font-bold uppercase tracking-tighter">
                                    <MapIcon size={16} /> General Info
                                </TabsTrigger>
                                <TabsTrigger value="builder" className="data-[state=active]:bg-transparent data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-400 rounded-none h-full px-2 gap-2 shrink-0 font-bold uppercase tracking-tighter">
                                    <LayoutGrid size={16} /> Seating Builder
                                </TabsTrigger>
                                <TabsTrigger value="import" className="data-[state=active]:bg-transparent data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-400 rounded-none h-full px-2 gap-2 shrink-0 font-bold uppercase tracking-tighter">
                                    <FileSpreadsheet size={16} /> Excel Import
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8">
                            <TabsContent value="general" className="m-0 space-y-10 focus-visible:outline-none">
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                                    <div className="lg:col-span-2 space-y-8">
                                        <div className="space-y-3">
                                            <Label htmlFor="name" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Venue Name</Label>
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
                                            <Label htmlFor="eventName" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Event Name</Label>
                                            <Input
                                                id="eventName"
                                                placeholder="e.g. Summer Festival 2026"
                                                className="h-14 bg-neutral-900 border-neutral-800 rounded-2xl focus:ring-emerald-500/20 text-lg font-bold"
                                                {...register("eventName")}
                                            />
                                            {errors.eventName && <p className="text-red-500 text-xs mt-1">{errors.eventName.message}</p>}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <div className="space-y-3">
                                                <Label htmlFor="rows" className="text-xs font-black text-gray-400 uppercase tracking-widest">Max Rows</Label>
                                                <Controller
                                                    name="rows"
                                                    control={control}
                                                    render={({ field }) => (
                                                        <NumericInput
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                            min={1}
                                                            max={50}
                                                            className="h-14 !bg-neutral-900"
                                                        />
                                                    )}
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <Label htmlFor="cols" className="text-xs font-black text-gray-400 uppercase tracking-widest">Max Cols</Label>
                                                <Controller
                                                    name="cols"
                                                    control={control}
                                                    render={({ field }) => (
                                                        <NumericInput
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                            min={1}
                                                            max={50}
                                                            className="h-14 !bg-neutral-900"
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-6">
                                            <div className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-neutral-900">
                                                <Label className="text-xs font-black text-emerald-400 uppercase tracking-widest">Seat Types & Pricing</Label>
                                                <Button type="button" size="sm" onClick={addSection} className="h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-[10px] font-black uppercase">
                                                    + Add Type
                                                </Button>
                                            </div>

                                            <div className="space-y-3">
                                                {sections.map((section, idx) => (
                                                    <div key={idx} className="flex gap-4 p-4 bg-neutral-900/50 border border-neutral-800 rounded-2xl items-end group transition-all hover:border-neutral-700">
                                                        <div className="flex-1 space-y-2">
                                                            <Label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">Name</Label>
                                                            <Input
                                                                value={section.name}
                                                                onChange={(e) => updateSection(idx, 'name', e.target.value)}
                                                                className="h-10 bg-neutral-950 border-neutral-800 rounded-xl font-bold text-sm"
                                                            />
                                                        </div>
                                                        <div className="w-32 space-y-2">
                                                            <Label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">Price ($)</Label>
                                                            <NumericInput
                                                                value={section.price}
                                                                onChange={(val) => updateSection(idx, 'price', val)}
                                                                min={0}
                                                                className="h-10 !bg-neutral-950"
                                                            />
                                                        </div>
                                                        <div className="w-max space-y-2">
                                                            <Label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">Color</Label>
                                                            <ColorPicker
                                                                value={section.color}
                                                                onChange={(val) => updateSection(idx, 'color', val)}
                                                                className="h-10 w-32"
                                                            />
                                                        </div>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => removeSection(idx)}
                                                            className="h-10 w-10 text-red-500/50 hover:text-red-500 hover:bg-red-500/10 rounded-xl shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            <Trash2 size={16} />
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-3xl p-8 flex flex-col justify-center shadow-lg shadow-emerald-500/5">
                                            <h4 className="text-emerald-400 font-black italic tracking-tighter mb-6 text-xl uppercase">Venue Statistics</h4>
                                            <div className="space-y-4 text-xs tracking-tight font-medium text-gray-400">
                                                <div className="flex justify-between items-center py-2 border-b border-emerald-500/10">
                                                    <span>GRID LAYOUT:</span>
                                                    <span className="text-white font-black">{watchRows} x {watchCols}</span>
                                                </div>
                                                <div className="flex justify-between items-center py-2 border-b border-emerald-500/10">
                                                    <span>ACTIVE SEATS:</span>
                                                    <span className="text-white font-black">{seatingMap.length}</span>
                                                </div>
                                                <div className="flex justify-between items-center py-2 border-b border-emerald-500/10">
                                                    <span>VENUE LEVELS:</span>
                                                    <span className="text-emerald-400 font-black uppercase text-right">{Array.from(new Set(seatingMap.map(s => s.level))).join(', ') || 'Main Floor'}</span>
                                                </div>
                                                <div className="flex justify-between items-center py-2">
                                                    <span>SEAT TYPES:</span>
                                                    <span className="text-white font-black">{sections.length}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="builder" className="m-0 focus-visible:outline-none">
                                <SeatingBuilder
                                    rows={watchRows}
                                    cols={watchCols}
                                    seatingMap={seatingMap}
                                    onChange={setSeatingMap}
                                    sections={sections}
                                    bookedSeats={bookedSeats}
                                />
                            </TabsContent>

                            <TabsContent value="import" className="m-0 focus-visible:outline-none">
                                <ExcelImport onImport={setSeatingMap} />
                            </TabsContent>
                        </div>
                    </Tabs>

                    <DialogFooter className="p-8 pt-4 border-t border-neutral-900 shrink-0 bg-black/40">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            className="h-14 px-8 rounded-2xl hover:bg-neutral-900 text-gray-400 hover:text-white font-black uppercase tracking-widest text-xs transition-colors"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit(onSubmit)}
                            disabled={isSubmitting}
                            className="h-14 px-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-sm transition-all shadow-2xl shadow-emerald-600/20"
                        >
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isEdit ? 'SAVE CONFIGURATION' : 'INITIALIZE VENUE'}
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
