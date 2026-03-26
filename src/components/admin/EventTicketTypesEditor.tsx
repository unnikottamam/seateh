"use client"

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/NumericInput";
import { Trash2, Plus, Tag, Ticket, Lock } from "lucide-react";

// Import shared types + helper for use in this file
import type {
    TicketCategory,
    TicketTypeV2,
    SectionPricing,
    SectionCategoryPricing,
    EventTicketConfig,
    TicketSubType,
    TicketType,
} from "@/lib/ticketConfig";
import { normaliseTicketConfig } from "@/lib/ticketConfig";

// Re-export so other components can still import from here
export type { TicketCategory, TicketTypeV2, SectionPricing, SectionCategoryPricing, EventTicketConfig, TicketSubType, TicketType };
export { normaliseTicketConfig };

// ─── Sub-components ───────────────────────────────────────────────────────────

interface CategoriesEditorProps {
    categories: TicketCategory[]
    onChange: (cats: TicketCategory[]) => void
    showLapOption?: boolean
    lockedLabels?: string[]
}

export function CategoriesEditor({ categories, onChange, showLapOption = true, lockedLabels = [] }: CategoriesEditorProps) {
    const add = () =>
        onChange([...categories, { label: "", ageHint: "", requiresSeat: true }]);

    const update = (i: number, field: keyof TicketCategory, val: string | boolean) =>
        onChange(categories.map((c, idx) => idx === i ? { ...c, [field]: val } : c));

    const remove = (i: number) => onChange(categories.filter((_, idx) => idx !== i));

    return (
        <div className="space-y-2">
            {categories.map((cat, i) => {
                const isLocked = lockedLabels.includes(cat.label);
                return (
                <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-3 space-y-2.5">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-5 h-5 rounded-md bg-violet-500/10 shrink-0">
                            <Tag size={10} className="text-violet-400" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-violet-400">
                            Category {i + 1}
                        </span>
                        {isLocked ? (
                            <div className="ml-auto flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-amber-400">
                                <Lock size={9} />
                                Has Orders
                            </div>
                        ) : (
                        <Button
                            type="button" variant="ghost" size="icon"
                            onClick={() => remove(i)}
                            className="ml-auto h-6 w-6 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                            <Trash2 size={11} />
                        </Button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Label</label>
                            <Input
                                placeholder="Adult, Child, Senior…"
                                value={cat.label}
                                onChange={e => update(i, "label", e.target.value)}
                                className="h-8 text-xs bg-neutral-900 border-neutral-700 rounded-md"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">
                                Age / Hint <span className="opacity-50 font-normal normal-case">(optional)</span>
                            </label>
                            <Input
                                placeholder="Ages 16+, Under 10…"
                                value={cat.ageHint || ""}
                                onChange={e => update(i, "ageHint", e.target.value)}
                                className="h-8 text-xs bg-neutral-900 border-neutral-700 rounded-md"
                            />
                        </div>
                    </div>

                    {showLapOption && (
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={!cat.requiresSeat}
                                onChange={() => update(i, "requiresSeat", !cat.requiresSeat)}
                                className="w-3.5 h-3.5 rounded accent-amber-400"
                            />
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${!cat.requiresSeat ? "text-amber-400" : "text-gray-500"}`}>
                                No separate seat needed (e.g. lap child)
                            </span>
                        </label>
                    )}
                </div>
                );
            })}

            <Button
                type="button" variant="ghost"
                onClick={add}
                className="w-full h-8 border border-dashed border-neutral-700 hover:border-violet-500/30 rounded-lg text-gray-600 hover:text-violet-400 text-[10px] font-bold uppercase tracking-widest transition-colors"
            >
                <Plus size={11} className="mr-1.5" />
                Add Category
            </Button>
        </div>
    );
}

// ─── Main Editor (TICKET_ONLY) ─────────────────────────────────────────────────

export interface EventTicketConstraints {
    lockedTicketTypes: Record<string, { minBasePrice: number; minCatPrices: Record<string, number> }>
    lockedCategories: string[]
}

interface EventTicketTypesEditorProps {
    value: EventTicketConfig
    onChange: (config: EventTicketConfig) => void
    constraints?: EventTicketConstraints
}

export default function EventTicketTypesEditor({ value, onChange, constraints }: EventTicketTypesEditorProps) {
    const { categories, ticketTypes = [] } = value;

    const isCatEnabled = (tt: TicketTypeV2, catLabel: string) =>
        !(tt.disabledCategories || []).includes(catLabel);

    const setCategories = (cats: TicketCategory[]) => {
        const labels = new Set(cats.map(c => c.label));
        const updatedTypes = ticketTypes.map(tt => {
            const newPrices: Record<string, number> = {};
            cats.forEach(c => {
                newPrices[c.label] = c.requiresSeat ? (tt.prices[c.label] ?? 0) : 0;
            });
            // prune removed labels from disabledCategories
            const disabledCategories = (tt.disabledCategories || []).filter(l => labels.has(l));
            return { ...tt, prices: newPrices, disabledCategories };
        });
        onChange({ ...value, categories: cats, ticketTypes: updatedTypes });
    };

    const addType = () => {
        const prices: Record<string, number> = {};
        categories.forEach(c => { prices[c.label] = 0; });
        onChange({ ...value, ticketTypes: [...ticketTypes, { name: "", maxTickets: 100, description: "", basePrice: 0, prices, disabledCategories: [] }] });
    };

    const updateType = (i: number, field: keyof Omit<TicketTypeV2, "prices" | "disabledCategories">, val: string | number) => {
        onChange({ ...value, ticketTypes: ticketTypes.map((t, idx) => idx === i ? { ...t, [field]: val } : t) });
    };

    const toggleCatEnabled = (typeIdx: number, catLabel: string) => {
        const tt = ticketTypes[typeIdx];
        const disabled = tt.disabledCategories || [];
        const newDisabled = disabled.includes(catLabel)
            ? disabled.filter(l => l !== catLabel)
            : [...disabled, catLabel];
        onChange({ ...value, ticketTypes: ticketTypes.map((t, i) => i === typeIdx ? { ...t, disabledCategories: newDisabled } : t) });
    };

    const updatePrice = (typeIdx: number, catLabel: string, price: number) => {
        const cat = categories.find(c => c.label === catLabel);
        const safePrice = cat?.requiresSeat === false ? 0 : price;
        onChange({ ...value, ticketTypes: ticketTypes.map((t, i) => i === typeIdx ? { ...t, prices: { ...t.prices, [catLabel]: safePrice } } : t) });
    };

    const removeType = (i: number) =>
        onChange({ ...value, ticketTypes: ticketTypes.filter((_, idx) => idx !== i) });

    return (
        <div className="space-y-4">

            {/* ── Global Categories ── */}
            <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.04] p-4 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                    <Tag size={12} className="text-violet-400 shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-violet-400">Ticket Categories</span>
                    <span className="text-[10px] text-gray-500 font-normal normal-case tracking-normal ml-1">— optional, shared across all ticket types</span>
                    <span className="ml-auto text-[9px] text-gray-600 italic">e.g. Adult, Child, Senior</span>
                </div>
                {categories.length === 0 && (
                    <p className="text-[10px] text-gray-600 px-0.5">Add categories to enable per-audience pricing across all ticket types.</p>
                )}
                <CategoriesEditor categories={categories} onChange={setCategories} showLapOption={false} lockedLabels={constraints?.lockedCategories} />
            </div>

            {/* ── Ticket Types ── */}
            <div className="space-y-3">
                <div className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-neutral-900">
                    <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">Ticket Types &amp; Pricing</span>
                    <Button type="button" size="sm" onClick={addType} className="h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-[10px] font-black uppercase">
                        + Add Type
                    </Button>
                </div>

                {ticketTypes.length === 0 && (
                    <p className="text-[11px] text-gray-600 italic text-center py-2">No ticket types yet. Add one above.</p>
                )}

                {ticketTypes.map((tt, i) => {
                    const typeConstraint = constraints?.lockedTicketTypes?.[tt.name];
                    const isTypeLocked = !!typeConstraint;
                    return (
                    <div key={i} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl overflow-hidden transition-all hover:border-neutral-700 group">
                        {/* Main row */}
                        <div className="p-4 space-y-3">
                            {/* Name + delete */}
                            <div className="flex items-start gap-2">
                                <div className="flex-1 min-w-0 space-y-2">
                                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter block">
                                        Name <span className="text-red-400">*</span>
                                    </label>
                                    <Input
                                        placeholder="VIP, Regular, Student…"
                                        value={tt.name}
                                        onChange={e => updateType(i, "name", e.target.value)}
                                        className={`h-10 bg-neutral-950 rounded-xl font-bold text-sm ${!tt.name.trim() ? "border-red-500/50 focus:ring-red-500/20" : "border-neutral-800"}`}
                                    />
                                    {!tt.name.trim() && (
                                        <p className="text-[10px] text-red-400 font-bold">Name is required</p>
                                    )}
                                </div>
                                {ticketTypes.length > 1 && (
                                    isTypeLocked ? (
                                        <div className="h-10 w-10 mt-6 flex items-center justify-center shrink-0" title="Cannot delete — has existing orders">
                                            <Lock size={14} className="text-amber-400" />
                                        </div>
                                    ) : (
                                        <Button
                                            type="button" variant="ghost" size="icon"
                                            onClick={() => removeType(i)}
                                            className="h-10 w-10 mt-6 text-red-500/50 hover:text-red-500 hover:bg-red-500/10 rounded-xl shrink-0"
                                        >
                                            <Trash2 size={16} />
                                        </Button>
                                    )
                                )}
                            </div>
                            {/* Price + Max Tickets */}
                            <div className={`grid gap-3 ${categories.length === 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {categories.length === 0 && (
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter block">
                                            Price ($)
                                            {isTypeLocked && typeConstraint.minBasePrice > 0 && (
                                                <span className="ml-1.5 text-amber-400 normal-case font-normal">(min ${typeConstraint.minBasePrice})</span>
                                            )}
                                        </label>
                                        <NumericInput
                                            value={tt.basePrice ?? 0}
                                            onChange={val => updateType(i, "basePrice", val)}
                                            min={typeConstraint?.minBasePrice ?? 0}
                                            className="h-10"
                                        />
                                    </div>
                                )}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter block">
                                        Max Tickets <span className="text-red-400">*</span>
                                    </label>
                                    <NumericInput
                                        value={tt.maxTickets}
                                        onChange={val => updateType(i, "maxTickets", val || 1)}
                                        min={1}
                                        className="h-10"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="px-4 pb-3">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter block mb-1">Description <span className="normal-case font-normal opacity-50">(optional)</span></label>
                            <Input
                                placeholder="Front row access, meet & greet…"
                                value={tt.description || ""}
                                onChange={e => updateType(i, "description", e.target.value)}
                                className="h-9 bg-neutral-950 border-neutral-800 rounded-xl text-sm"
                            />
                        </div>

                        {/* Per-category pricing rows */}
                        {categories.length > 0 && (
                            <div className="px-4 pb-4 space-y-2">
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">Pricing by Category</p>
                                {categories.map((cat, ci) => {
                                    const enabled = isCatEnabled(tt, cat.label);
                                    return (
                                        <div key={ci} className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${
                                            enabled
                                                ? "border-neutral-700/60 bg-neutral-900/50"
                                                : "border-neutral-800/40 bg-neutral-900/20 opacity-50"
                                        }`}>
                                            <label className="flex items-center gap-2 cursor-pointer select-none min-w-0 flex-1">
                                                <input
                                                    type="checkbox"
                                                    checked={enabled}
                                                    onChange={() => toggleCatEnabled(i, cat.label)}
                                                    className="w-3.5 h-3.5 rounded accent-emerald-500 shrink-0"
                                                />
                                                <span className={`text-[11px] font-bold truncate ${!cat.requiresSeat ? "text-amber-400" : "text-gray-300"}`}>
                                                    {cat.label || <span className="opacity-40 italic">Unnamed</span>}
                                                </span>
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
                                                <div className="flex flex-col items-end shrink-0 gap-0.5">
                                                    <NumericInput
                                                        value={tt.prices[cat.label] ?? 0}
                                                        onChange={val => updatePrice(i, cat.label, val)}
                                                        min={typeConstraint?.minCatPrices?.[cat.label] ?? 0}
                                                        className="h-9 w-36"
                                                    />
                                                    {typeConstraint?.minCatPrices?.[cat.label] !== undefined && (
                                                        <span className="text-[9px] text-amber-400">min ${typeConstraint.minCatPrices[cat.label]}</span>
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
    );
}
