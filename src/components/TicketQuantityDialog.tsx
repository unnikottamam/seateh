import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { AlertTriangle, Baby, Minus, Plus } from 'lucide-react';
import type { TicketCategory } from './admin/EventTicketTypesEditor';

export interface CategorySelection {
    categoryLabel: string
    quantity: number
    requiresSeat: boolean
    ageHint?: string
}

export interface TicketQuantityDialogProps {
    isOpen: boolean
    /** Called with (totalSeatCount, categorySelections) */
    onSelectQuantity: (totalSeats: number, categorySelections?: CategorySelection[]) => void
    initialQuantity: number
    /** Global categories from EventTicketConfig.categories */
    categories?: TicketCategory[]
    /** Current selections to pre-populate when re-opening for editing */
    currentSelections?: CategorySelection[]
}

export default function TicketQuantityDialog({
    isOpen,
    onSelectQuantity,
    initialQuantity,
    categories = [],
    currentSelections,
}: TicketQuantityDialogProps) {
    const [showExtended, setShowExtended] = useState(false);
    const [catQtys, setCatQtys] = useState<Record<string, number>>({});
    const [lapPolicyAcknowledged, setLapPolicyAcknowledged] = useState(false);
    const [pendingLapLabel, setPendingLapLabel] = useState<string | null>(null);

    const hasCategoryMode = categories.length > 0;

    useEffect(() => {
        if (isOpen) {
            setShowExtended(initialQuantity >= 10);
            // Pre-populate from current selections when editing; otherwise reset
            if (currentSelections && currentSelections.length > 0) {
                const restored: Record<string, number> = {};
                currentSelections.forEach(s => { restored[s.categoryLabel] = s.quantity; });
                setCatQtys(restored);
                setLapPolicyAcknowledged(currentSelections.some(s => !s.requiresSeat));
            } else {
                setCatQtys({});
                setLapPolicyAcknowledged(false);
            }
            setPendingLapLabel(null);
        } else {
            setShowExtended(false);
        }
    }, [isOpen]); // intentionally omit currentSelections/initialQuantity — only re-run on open/close

    // ── Simple mode ────────────────────────────────────────────────────────────

    const renderBlocks = (start: number, end: number) =>
        Array.from({ length: end - start + 1 }).map((_, i) => {
            const num = start + i;
            const isSelected = num === initialQuantity;
            return (
                <button
                    key={num}
                    onClick={() => onSelectQuantity(num)}
                    className={cn(
                        "h-16 w-16 sm:h-20 sm:w-20 rounded-2xl flex items-center justify-center transition-all duration-300 transform",
                        isSelected
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-400 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                            : "bg-neutral-900 border border-neutral-800 hover:border-emerald-500/50 hover:bg-emerald-500/10 text-white hover:text-emerald-400 hover:scale-110",
                        "text-2xl sm:text-3xl font-black focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    )}
                >
                    {num}
                </button>
            );
        });

    // ── Category mode ──────────────────────────────────────────────────────────

    const setCatQty = (label: string, val: number) => {
        const cat = categories.find(c => c.label === label);
        const isLap = cat && !cat.requiresSeat;
        const currentQty = catQtys[label] || 0;
        // First lap seat addition requires acknowledgment
        if (isLap && val > 0 && currentQty === 0 && !lapPolicyAcknowledged) {
            setPendingLapLabel(label);
            return;
        }
        setCatQtys(prev => ({ ...prev, [label]: Math.max(0, val) }));
    };

    const confirmLapPolicy = () => {
        setLapPolicyAcknowledged(true);
        if (pendingLapLabel) {
            setCatQtys(prev => ({ ...prev, [pendingLapLabel]: 1 }));
            setPendingLapLabel(null);
        }
    };

    const totalSeats = categories
        .filter(c => c.requiresSeat)
        .reduce((sum, c) => sum + (catQtys[c.label] || 0), 0);

    const totalTickets = categories.reduce((sum, c) => sum + (catQtys[c.label] || 0), 0);
    const lapQty = categories.filter(c => !c.requiresSeat).reduce((sum, c) => sum + (catQtys[c.label] || 0), 0);
    const adultQty = categories.filter(c => c.requiresSeat).reduce((sum, c) => sum + (catQtys[c.label] || 0), 0);
    const onlyLapSelected = lapQty > 0 && adultQty === 0;

    const handleChooseSeats = () => {
        const selections: CategorySelection[] = categories
            .map(c => ({ categoryLabel: c.label, quantity: catQtys[c.label] || 0, requiresSeat: c.requiresSeat, ageHint: c.ageHint }))
            .filter(s => s.quantity > 0);
        onSelectQuantity(totalSeats, selections);
    };

    // ── Render ─────────────────────────────────────────────────────────────────

    return (
        <>
        <Dialog open={isOpen} onOpenChange={() => { }}>
            <DialogContent
                // @ts-ignore
                hideCloseButton={true}
                className="w-[95vw] sm:max-w-xl bg-black border-neutral-800 shadow-2xl max-h-[85svh] flex flex-col overflow-hidden p-0"
            >
                {/* Fixed header */}
                <div className="p-8 pb-4 shrink-0">
                    <DialogHeader className="text-center">
                        <DialogTitle className="text-3xl font-black tracking-tighter uppercase italic bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent inline-block mx-auto mb-2">
                            How Many Tickets?
                        </DialogTitle>
                        <DialogDescription className="text-gray-400 text-sm font-medium tracking-wide">
                            {hasCategoryMode
                                ? "Select the number of tickets per category."
                                : "Please select the number of seats you'd like to reserve."}
                        </DialogDescription>
                    </DialogHeader>
                </div>

                {hasCategoryMode ? (
                    <>
                        {/* Scrollable category content */}
                        <div className="flex-1 overflow-y-auto px-8 pb-2">
                            <div className="space-y-2">
                                {categories.map(cat => {
                                    const qty = catQtys[cat.label] || 0;
                                    const isLap = !cat.requiresSeat;
                                    return (
                                        <div key={cat.label} className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-neutral-800 bg-neutral-900/40">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className={cn("text-sm font-bold", isLap ? "text-amber-300" : "text-white")}>
                                                        {cat.label}
                                                    </span>
                                                    {isLap && (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[9px] font-black uppercase tracking-widest">
                                                            <Baby size={9} />
                                                            Lap
                                                        </span>
                                                    )}
                                                </div>
                                                {cat.ageHint && (
                                                    <p className="text-[10px] text-gray-600 mt-0.5">{cat.ageHint}</p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => setCatQty(cat.label, qty - 1)}
                                                    disabled={qty === 0}
                                                    className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-neutral-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    <Minus size={12} />
                                                </button>
                                                <span className="w-7 text-center font-black text-white text-base tabular-nums">{qty}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setCatQty(cat.label, qty + 1)}
                                                    className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-emerald-500/50 transition-colors"
                                                >
                                                    <Plus size={12} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Fixed category footer */}
                        <div className="px-8 pb-8 pt-4 border-t border-neutral-800 shrink-0 bg-black space-y-3">
                            {onlyLapSelected && (
                                <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25">
                                    <AlertTriangle size={13} className="text-red-400 mt-0.5 shrink-0" />
                                    <p className="text-[11px] text-red-400 font-bold leading-relaxed">
                                        Lap seats cannot be booked alone. Add at least one adult ticket to continue.
                                    </p>
                                </div>
                            )}
                            <div className="flex items-center justify-between gap-4">
                                <div className="text-sm text-gray-400">
                                    {totalSeats > 0 && (
                                        <>Seats needed: <span className="font-black text-white">{totalSeats}</span></>
                                    )}
                                    {totalSeats === 0 && totalTickets > 0 && (
                                        <span className="font-black text-amber-400">{totalTickets} lap ticket{totalTickets !== 1 ? 's' : ''} (no seat)</span>
                                    )}
                                </div>
                                <Button
                                    onClick={handleChooseSeats}
                                    disabled={totalTickets === 0 || onlyLapSelected}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-6 rounded-xl shadow-lg shadow-emerald-600/20 disabled:opacity-40"
                                >
                                    {totalSeats > 0 ? 'Choose Seats' : 'Continue'}
                                </Button>
                            </div>
                        </div>
                    </>
                ) : (
                    /* Simple mode */
                    <div className="flex-1 overflow-y-auto px-8 pb-2">
                        <div className="flex flex-col items-center gap-6">
                            <div className="grid grid-cols-3 gap-3 sm:gap-4 w-fit mx-auto">
                                {renderBlocks(1, 9)}
                            </div>

                            {!showExtended ? (
                                <div className="w-full flex justify-center mt-2 pb-6">
                                    <Button
                                        variant="ghost"
                                        onClick={() => setShowExtended(true)}
                                        className="h-12 w-full max-w-[200px] rounded-xl text-xs font-black tracking-widest uppercase text-gray-500 hover:text-white hover:bg-white/5"
                                    >
                                        10+ Tickets
                                    </Button>
                                </div>
                            ) : (
                                <div className="w-full animate-in fade-in slide-in-from-top-4 duration-300 pb-6">
                                    <div className="w-full h-px bg-neutral-800 my-4" />
                                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 sm:gap-4 w-fit mx-auto">
                                        {renderBlocks(10, 20)}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>

        {/* Lap Policy Acknowledgment Dialog */}
        <Dialog open={!!pendingLapLabel} onOpenChange={(o) => { if (!o) setPendingLapLabel(null); }}>
            <DialogContent className="max-w-md p-0 border-neutral-800 bg-neutral-950">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle className="flex items-center gap-2 text-amber-400 font-black text-lg">
                        <AlertTriangle size={18} className="shrink-0" />
                        Lap Seat Policy
                    </DialogTitle>
                </DialogHeader>
                <div className="p-6 pt-4 space-y-4">
                    <p className="text-sm text-gray-300 leading-relaxed">
                        By selecting a <strong className="text-amber-300">lap seat</strong>, you acknowledge the following policy:
                    </p>
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 space-y-3">
                        <p className="text-sm text-amber-200/80 leading-relaxed">
                            Each lap ticket holder must be accompanied by <strong className="text-amber-300">one adult (18 years or older)</strong> who holds their own valid ticket. One adult may accommodate <strong className="text-amber-300">only one lap child per seat</strong>.
                        </p>
                        <p className="text-xs text-amber-400/70 leading-relaxed border-t border-amber-500/20 pt-3">
                            Entry may be denied if a 1:1 adult-to-lap-child ratio cannot be verified at the door. The ticket holder accepts full responsibility for compliance with this policy.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                        <Button
                            type="button"
                            variant="ghost"
                            className="hover:bg-neutral-900 text-gray-500 hover:text-white h-10 px-4 rounded-xl"
                            onClick={() => setPendingLapLabel(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={confirmLapPolicy}
                            className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-black h-10 px-5 rounded-xl"
                        >
                            I Understand — Add Lap Seat
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
        </>
    );
}
