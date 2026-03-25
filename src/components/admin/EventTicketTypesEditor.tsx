"use client"

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, Ticket, Users } from "lucide-react";

export interface TicketSubType {
    label: string;        // e.g. "Adult (16+)", "Child (10–15)", "Lap Child (Under 10)"
    ageHint?: string;     // Optional display hint, e.g. "Ages 16 and above"
    price: number;
    requiresSeat: boolean; // false = no separate seat needed (e.g. lap child)
}

export interface TicketType {
    name: string;
    price: number;         // Used only when hasSubTypes is false
    maxTickets: number;    // Total capacity shared across all sub-types
    description?: string;
    hasSubTypes?: boolean;
    subTypes?: TicketSubType[];
}

interface EventTicketTypesEditorProps {
    value: TicketType[];
    onChange: (items: TicketType[]) => void;
}

export default function EventTicketTypesEditor({ value, onChange }: EventTicketTypesEditorProps) {
    const add = () => {
        onChange([...value, { name: "", price: 0, maxTickets: 100, description: "", hasSubTypes: false, subTypes: [] }]);
    };

    const update = (index: number, field: keyof TicketType, val: TicketType[keyof TicketType]) => {
        onChange(value.map((item, i) => i === index ? { ...item, [field]: val } : item));
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };

    const toggleSubTypes = (index: number) => {
        const item = value[index];
        const nextHas = !item.hasSubTypes;
        onChange(value.map((it, i) => i === index ? {
            ...it,
            hasSubTypes: nextHas,
            subTypes: nextHas && !it.subTypes?.length
                ? [{ label: "", ageHint: "", price: 0, requiresSeat: true }]
                : it.subTypes,
        } : it));
    };

    const addSubType = (typeIndex: number) => {
        const item = value[typeIndex];
        update(typeIndex, "subTypes", [...(item.subTypes || []), { label: "", ageHint: "", price: 0, requiresSeat: true }]);
    };

    const updateSubType = (typeIndex: number, subIndex: number, field: keyof TicketSubType, val: string | number | boolean) => {
        const item = value[typeIndex];
        update(typeIndex, "subTypes", (item.subTypes || []).map((st, i) =>
            i === subIndex ? { ...st, [field]: val } : st
        ));
    };

    const removeSubType = (typeIndex: number, subIndex: number) => {
        const item = value[typeIndex];
        update(typeIndex, "subTypes", (item.subTypes || []).filter((_, i) => i !== subIndex));
    };

    return (
        <div className="space-y-3">
            {value.map((item, i) => (
                <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 shrink-0">
                            <Ticket size={12} className="text-emerald-400" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">
                            Ticket Type {i + 1}
                        </span>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(i)}
                            className="ml-auto shrink-0 h-7 w-7 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                            <Trash2 size={13} />
                        </Button>
                    </div>

                    {/* Name + Max Tickets */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Name</label>
                            <Input
                                placeholder="VIP, Regular, Student..."
                                value={item.name}
                                onChange={(e) => update(i, "name", e.target.value)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Max Tickets</label>
                            <Input
                                type="number"
                                min={1}
                                step={1}
                                placeholder="100"
                                value={item.maxTickets}
                                onChange={(e) => update(i, "maxTickets", parseInt(e.target.value) || 1)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                        </div>
                    </div>

                    {/* Price — only when sub-types are off */}
                    {!item.hasSubTypes && (
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Price ($)</label>
                            <Input
                                type="number"
                                min={0}
                                step={0.01}
                                placeholder="0.00"
                                value={item.price}
                                onChange={(e) => update(i, "price", parseFloat(e.target.value) || 0)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                        </div>
                    )}

                    {/* Description */}
                    <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Description (optional)</label>
                        <Input
                            placeholder="Front row access, meet & greet included..."
                            value={item.description || ""}
                            onChange={(e) => update(i, "description", e.target.value)}
                            className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                        />
                    </div>

                    {/* Sub-type pricing toggle */}
                    <button
                        type="button"
                        onClick={() => toggleSubTypes(i)}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border transition-colors text-left ${
                            item.hasSubTypes
                                ? "border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-400"
                                : "border-neutral-700 bg-neutral-900/30 text-gray-500 hover:border-neutral-600 hover:text-gray-400"
                        }`}
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <Users size={13} className="shrink-0" />
                            <div className="min-w-0">
                                <p className="text-[11px] font-black uppercase tracking-wider leading-tight">
                                    Sub-type Pricing
                                </p>
                                <p className="text-[10px] font-normal leading-snug mt-0.5 normal-case tracking-normal opacity-60">
                                    {item.hasSubTypes
                                        ? "Prices vary by category (e.g. age groups)"
                                        : "Enable for age-based or category pricing (Adult, Child, Senior…)"}
                                </p>
                            </div>
                        </div>
                        {/* Toggle pill */}
                        <div className={`shrink-0 relative w-7 h-4 rounded-full border transition-all duration-200 ${
                            item.hasSubTypes
                                ? "bg-emerald-500/20 border-emerald-500/40"
                                : "bg-neutral-800 border-neutral-700"
                        }`}>
                            <div className={`absolute top-0.5 w-3 h-3 rounded-full transition-all duration-200 ${
                                item.hasSubTypes ? "left-3.5 bg-emerald-400" : "left-0.5 bg-neutral-600"
                            }`} />
                        </div>
                    </button>

                    {/* Sub-type editor */}
                    {item.hasSubTypes && (
                        <div className="space-y-2 pt-1">
                            <p className="text-[10px] font-black uppercase tracking-wider text-gray-500 px-0.5">Categories</p>
                            {(item.subTypes || []).map((st, si) => (
                                <div key={si} className="rounded-lg border border-neutral-700/60 bg-neutral-900/70 p-3 space-y-2.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[9px] font-black uppercase tracking-widest text-gray-600">
                                            Category {si + 1}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeSubType(i, si)}
                                            className="ml-auto h-6 w-6 text-red-500/70 hover:text-red-400 hover:bg-red-500/10"
                                        >
                                            <Trash2 size={11} />
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="col-span-2 sm:col-span-1">
                                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1 block">
                                                Label
                                            </label>
                                            <Input
                                                placeholder="Adult (16+), Child, Senior…"
                                                value={st.label}
                                                onChange={(e) => updateSubType(i, si, "label", e.target.value)}
                                                className="h-8 text-xs bg-neutral-900 border-neutral-700 rounded-md"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1 block">
                                                Price ($)
                                            </label>
                                            <Input
                                                type="number"
                                                min={0}
                                                step={0.01}
                                                placeholder="0.00"
                                                value={st.price}
                                                onChange={(e) => updateSubType(i, si, "price", parseFloat(e.target.value) || 0)}
                                                className="h-8 text-xs bg-neutral-900 border-neutral-700 rounded-md"
                                            />
                                        </div>
                                        <div className="col-span-2 sm:col-span-1">
                                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-600 mb-1 block">
                                                Age / Category Hint{" "}
                                                <span className="normal-case font-normal opacity-50">(optional)</span>
                                            </label>
                                            <Input
                                                placeholder="e.g. Ages 16 and above, Under 10…"
                                                value={st.ageHint || ""}
                                                onChange={(e) => updateSubType(i, si, "ageHint", e.target.value)}
                                                className="h-8 text-xs bg-neutral-900 border-neutral-700 rounded-md"
                                            />
                                        </div>
                                    </div>

                                    {/* Requires own seat toggle */}
                                    <button
                                        type="button"
                                        onClick={() => updateSubType(i, si, "requiresSeat", !st.requiresSeat)}
                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-[10px] font-bold uppercase tracking-wider transition-colors ${
                                            st.requiresSeat
                                                ? "border-neutral-700 bg-neutral-800/50 text-gray-500 hover:border-neutral-600"
                                                : "border-amber-500/30 bg-amber-500/10 text-amber-400"
                                        }`}
                                    >
                                        <div className={`w-3 h-3 rounded-full border flex-shrink-0 transition-colors ${
                                            st.requiresSeat
                                                ? "border-gray-600 bg-neutral-700"
                                                : "border-amber-400/60 bg-amber-500/30"
                                        }`} />
                                        {st.requiresSeat
                                            ? "Requires own seat / ticket"
                                            : "No separate seat needed (e.g. lap child)"}
                                    </button>
                                </div>
                            ))}

                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => addSubType(i)}
                                className="w-full h-8 border border-dashed border-neutral-700 hover:border-emerald-500/30 rounded-lg text-gray-600 hover:text-emerald-400 text-[10px] font-bold uppercase tracking-widest transition-colors"
                            >
                                <Plus size={11} className="mr-1.5" />
                                Add Category
                            </Button>
                        </div>
                    )}
                </div>
            ))}

            <Button
                type="button"
                variant="ghost"
                onClick={add}
                className="w-full h-10 border border-dashed border-neutral-700 hover:border-emerald-500/50 rounded-xl text-gray-500 hover:text-emerald-400 text-xs font-bold uppercase tracking-widest transition-colors"
            >
                <Plus size={13} className="mr-2" />
                Add Ticket Type
            </Button>
        </div>
    );
}
