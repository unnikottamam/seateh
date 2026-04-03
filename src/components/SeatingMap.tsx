"use client"

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Timer, Pencil } from 'lucide-react';
import CheckoutForm from './CheckoutForm';
import TicketQuantityDialog, { type CategorySelection } from './TicketQuantityDialog';
import type { TicketCategory } from './admin/EventTicketTypesEditor';
import type { SeatingSection } from './admin/SeatingBuilder';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { StatusDialog } from "@/components/ui/StatusDialog"
import { cn } from "@/lib/utils"
import { seatService } from '@/lib/seatService';
import { useRealtimeSeats, type Seat } from '@/hooks/useRealtimeSeats';

import AdminReservationDialog from './admin/AdminReservationDialog';
import PaymentSuccessDialog from './PaymentSuccessDialog';
import { calculateBreakdown, type OrderBreakdown } from '@/lib/feeCalculator';

export interface SeatingMapProps {
    eventId: string;
    isAdminMode?: boolean;
    faqs?: { question: string; answer: string; icon?: string | null }[];
    refundable?: boolean;
    feeConfig?: {
        feePaidBy: string;
        taxPaidBy: string;
        taxProvinceCode: string | null;
        taxRatePercent: number;
    };
}

export default function SeatingMap({ eventId, isAdminMode = false, faqs = [], refundable, feeConfig }: SeatingMapProps) {
    const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
    const [currentLevel, setCurrentLevel] = useState('Main Floor');
    const [showCheckout, setShowCheckout] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [orderId, setOrderId] = useState<string>('');
    const [successOrderData, setSuccessOrderData] = useState<{ seats: Seat[], total: number } | null>(null);

    // Ticket Quantity / Category State
    const [requiredTickets, setRequiredTickets] = useState<number | null>(null);
    const [isQuantityDialogOpen, setIsQuantityDialogOpen] = useState(!isAdminMode);
    const [categorySelections, setCategorySelections] = useState<CategorySelection[]>([]);
    const [mounted, setMounted] = useState(false);

    // Sequential per-category seat picking
    // pickQueue: categories that require a seat, ordered
    // pickingIndex: which queue entry we're currently picking for
    // pickedSeatsByCat: seatIds already assigned per category label
    const [pickQueue, setPickQueue] = useState<(CategorySelection & { needed: number })[]>([]);
    const [pickingIndex, setPickingIndex] = useState<number>(0);
    // seatsByCat: Record<categoryLabel, Seat[]>
    const [seatsByCat, setSeatsByCat] = useState<Record<string, Seat[]>>({});

    useEffect(() => {
        setMounted(true);
    }, []);

    // Smart Seat Selection State
    const [showStrandedConfirm, setShowStrandedConfirm] = useState(false);
    const [pendingStrandedSelection, setPendingStrandedSelection] = useState<{ seats: Seat[], base: Seat[] }>({ seats: [], base: [] });

    // Backend interactions
    const [isLocking, setIsLocking] = useState(false);
    const [lockError, setLockError] = useState<string | null>(null);
    const [showExpiryDialog, setShowExpiryDialog] = useState(false);

    // Use our new custom hook for State and Realtime DB
    const {
        seatMap,
        setSeatMap,
        event,
        loading,
        lockToken,
        setLockToken,
        lockExpiry,
        setLockExpiry,
        timeLeft,
        clearLockState,
        refreshSeats,
    } = useRealtimeSeats(eventId);

    const isUnderOne = timeLeft?.startsWith('0:') && !timeLeft.includes('-');
    const isUnderThirty = isUnderOne && parseInt(timeLeft!.split(':')[1] || '60', 10) < 30;
    const isExpired = timeLeft === '0:00' || timeLeft?.includes('-');


    const BASE_LEVEL = 'Main Floor';
    const allSeats = Object.values(seatMap);
    const levels = allSeats
        .map(s => s.level || BASE_LEVEL)
        .filter((value, index, self) => self.indexOf(value) === index);
    const filteredSeats = allSeats.filter(s => (s.level || BASE_LEVEL) === currentLevel);
    const baseSeats = allSeats.filter(s => (s.level || BASE_LEVEL) === BASE_LEVEL);

    // Grid dimensions are determined by the union of active level and base level to ensure alignment
    const combinedSeats = currentLevel === BASE_LEVEL ? filteredSeats : [...filteredSeats, ...baseSeats];
    const maxRow = Math.max(...combinedSeats.map(s => s.row), 0);
    const maxCol = Math.max(...combinedSeats.map(s => s.col), 0);

    const validRows = Array.from({ length: maxRow || 0 })
        .map((_, i) => i + 1)
        .filter(r => combinedSeats.some(s => s.row === r));

    // Category-aware seat selection helpers
    const currentPickEntry = pickQueue[pickingIndex] ?? null;
    const seatsPickedForCurrentCat = currentPickEntry
        ? (seatsByCat[currentPickEntry.categoryLabel] || []).length
        : 0;
    const seatsNeededForCurrentCat = currentPickEntry?.needed ?? 0;
    const isSequentialMode = pickQueue.length > 0;

    const toggleSeat = (seat: Seat) => {
        if (seat.status === 'SOLD') return;
        if (!requiredTickets && !isAdminMode) return; // Must select quantity first in public mode

        const isSelected = selectedSeats.find((s) => s.id === seat.id);

        // Deselecting a currently selected seat
        if (isSelected) {
            if (isSequentialMode && !isAdminMode) {
                // Find which category this seat belongs to and deselect from there
                let found = false;
                const newSeatsByCat = { ...seatsByCat };
                for (const [label, seats] of Object.entries(newSeatsByCat)) {
                    if (seats.some(s => s.id === seat.id)) {
                        newSeatsByCat[label] = seats.filter(s => s.id !== seat.id);
                        found = true;
                        break;
                    }
                }
                if (found) {
                    setSeatsByCat(newSeatsByCat);
                    setSelectedSeats(selectedSeats.filter(s => s.id !== seat.id));
                    // If we had moved past this category, rewind pick index
                    const catLabel = Object.entries(seatsByCat).find(([_, seats]) => seats.some(s => s.id === seat.id))?.[0];
                    const queueIdx = pickQueue.findIndex(q => q.categoryLabel === catLabel);
                    if (queueIdx >= 0 && queueIdx < pickingIndex) {
                        setPickingIndex(queueIdx);
                    }
                }
            } else {
                setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
            }
            return;
        }

        if (isAdminMode) {
            setSelectedSeats([...selectedSeats, seat]);
            return;
        }

        if (isSequentialMode && currentPickEntry) {
            // Block seats whose section is disabled for the current category
            const venueSections = (event?.sections || []) as SeatingSection[];
            const sectionCfg = venueSections.find(s => s.name === seat.type);
            if (sectionCfg?.categoryPricing && sectionCfg.categoryPricing[currentPickEntry.categoryLabel]?.enabled === false) return;

            if (seatsPickedForCurrentCat >= seatsNeededForCurrentCat) {
                // Already filled this category — clicking a new seat starts it over
                const newSeatsByCat = { ...seatsByCat, [currentPickEntry.categoryLabel]: [] };
                setSeatsByCat(newSeatsByCat);
                // Remove those seats from selectedSeats
                const removedIds = (seatsByCat[currentPickEntry.categoryLabel] || []).map(s => s.id);
                const updatedSelected = selectedSeats.filter(s => !removedIds.includes(s.id));
                attemptContiguousSelection(seat, updatedSelected, currentPickEntry.needed, (pickedBlock) => {
                    const updatedByCat = { ...newSeatsByCat, [currentPickEntry.categoryLabel]: pickedBlock };
                    setSeatsByCat(updatedByCat);
                    setSelectedSeats([...updatedSelected, ...pickedBlock]);
                    if (pickedBlock.length === currentPickEntry.needed) advancePicking(updatedByCat);
                });
                return;
            }

            // Add to current category
            const newCatSeats = [...(seatsByCat[currentPickEntry.categoryLabel] || []), seat];
            const newSeatsByCat = { ...seatsByCat, [currentPickEntry.categoryLabel]: newCatSeats };
            setSeatsByCat(newSeatsByCat);
            const newSelectedSeats = [...selectedSeats, seat];
            setSelectedSeats(newSelectedSeats);

            if (newCatSeats.length === currentPickEntry.needed) {
                advancePicking(newSeatsByCat);
            }
            return;
        }

        // Non-sequential (no categories or admin)
        if (selectedSeats.length === requiredTickets) {
            attemptContiguousSelection(seat, []);
            return;
        }
        if (selectedSeats.length === 0 && requiredTickets! > 1) {
            attemptContiguousSelection(seat, []);
            return;
        }
        if (selectedSeats.length >= requiredTickets!) return;
        setSelectedSeats([...selectedSeats, seat]);
    };

    const advancePicking = (currentSeatsByCat: Record<string, Seat[]>) => {
        const nextIndex = pickingIndex + 1;
        if (nextIndex >= pickQueue.length) {
            // All categories filled — done
        } else {
            setPickingIndex(nextIndex);
        }
    };

    const attemptContiguousSelection = (
        clickedSeat: Seat,
        currentSelectionBase: Seat[],
        sizeOverride?: number,
        onPicked?: (seats: Seat[]) => void,
    ) => {
        const needed = sizeOverride ?? requiredTickets!;
        // 1. Gather all currently available seats in the same row
        const availableInRow = filteredSeats.filter(s =>
            s.row === clickedSeat.row &&
            s.status !== 'SOLD' &&
            !(s.status === 'LOCKED' && s.lockToken !== lockToken)
        ).sort((a, b) => a.col - b.col);

        // Not enough seats in the whole row? Just grab the single clicked seat.
        if (availableInRow.length < needed) {
            if (onPicked) onPicked([clickedSeat]);
            else setSelectedSeats([...currentSelectionBase, clickedSeat]);
            return;
        }

        // 2. Identify the contiguous physical bounds (segment) that contains the clicked seat
        let segmentStart = clickedSeat.col;
        let segmentEnd = clickedSeat.col;

        // Walk left
        while (availableInRow.find(s => s.col === segmentStart - 1)) { segmentStart--; }
        // Walk right
        while (availableInRow.find(s => s.col === segmentEnd + 1)) { segmentEnd++; }

        const segmentLength = segmentEnd - segmentStart + 1;

        // If even the contiguous segment is too small, fallback to single seat
        if (segmentLength < needed) {
            if (onPicked) onPicked([clickedSeat]);
            else setSelectedSeats([...currentSelectionBase, clickedSeat]);
            return;
        }

        // 3. Evaluate all potential blocks of size `needed` that contain the clicked seat
        const scoredBlocks: any[] = [];

        const minStartCol = Math.max(segmentStart, clickedSeat.col - needed + 1);
        const maxStartCol = Math.min(clickedSeat.col, segmentEnd - needed + 1);

        for (let startCol = minStartCol; startCol <= maxStartCol; startCol++) {
            const endCol = startCol + needed - 1;

            // Extract the physical seat objects for this block
            const block: Seat[] = [];
            for (let c = startCol; c <= endCol; c++) {
                block.push(availableInRow.find(s => s.col === c)!);
            }

            // Calculate gaps relative to the local contiguous segment bounds
            const gapLeft = startCol - segmentStart;
            const gapRight = segmentEnd - endCol;

            // A gap of exactly 1 is a "stranded seat". Safe blocks have NO gaps of 1.
            const leavesStrandedLeft = gapLeft === 1;
            const leavesStrandedRight = gapRight === 1;
            const isSafe = !leavesStrandedLeft && !leavesStrandedRight;

            // Score: Base points for being safe, plus decimal points to prioritize packing against an edge
            // Packing heuristic: Maximize the LARGEST remaining gap so groups can still buy together
            let score = isSafe ? 1000 : 0;
            score += Math.max(gapLeft, gapRight);

            scoredBlocks.push({ block, score, gapLeft, gapRight, isSafe });
        }

        // No blocks available? Fallback
        if (scoredBlocks.length === 0) {
            if (onPicked) onPicked([clickedSeat]);
            else setSelectedSeats([...currentSelectionBase, clickedSeat]);
            return;
        }

        // 4. Sort blocks by score descending
        scoredBlocks.sort((a, b) => b.score - a.score);
        const bestOption = scoredBlocks[0];

        // 5. If the best option is STILL unsafe, they are forcing a stranded seat
        if (!bestOption.isSafe) {
            if (onPicked) {
                // In sequential mode, skip stranded warning — just pick best
                onPicked(bestOption.block);
            } else {
                setPendingStrandedSelection({ seats: bestOption.block, base: currentSelectionBase });
                setShowStrandedConfirm(true);
            }
            return;
        }

        // 6. Otherwise, safe block found. Select it!
        if (onPicked) onPicked(bestOption.block);
        else setSelectedSeats([...currentSelectionBase, ...bestOption.block]);
    };

    const buildTicketSelections = () => {
        const venueSections = (event?.sections || []) as SeatingSection[];
        
        if (isSequentialMode) {
            return categorySelections.map(cs => {
                const seats = cs.requiresSeat ? (seatsByCat[cs.categoryLabel] || []) : [];
                let price = 0;
                if (seats.length > 0) {
                    const section = venueSections.find(s => s.name === seats[0].type);
                    price = section?.categoryPricing?.[cs.categoryLabel]?.price ?? seats[0].price;
                }
                return {
                    sectionName: seats[0]?.type || '',
                    categoryLabel: cs.categoryLabel,
                    price,
                    quantity: cs.quantity,
                    requiresSeat: cs.requiresSeat,
                    seatIds: seats.map(s => s.id),
                };
            });
        } else {
            // For standard seat picking, we only need to pass Lap Seats down for the receipt/PDF rendering
            const lapCategories = categorySelections.filter(c => !c.requiresSeat);
            return lapCategories.map(cs => {
                return {
                    sectionName: 'Lap Seat',
                    categoryLabel: cs.categoryLabel,
                    price: 0,
                    quantity: cs.quantity,
                    requiresSeat: false,
                    seatIds: [],
                };
            });
        }
    };

    const calculateSubtotal = () => {
        if (isSequentialMode && categorySelections.length > 0) {
            const venueSections = (event?.sections || []) as SeatingSection[];
            return categorySelections.reduce((sum, cs) => {
                const seats = cs.requiresSeat ? (seatsByCat[cs.categoryLabel] || []) : [];
                if (seats.length > 0) {
                    const section = venueSections.find(s => s.name === seats[0].type);
                    const price = section?.categoryPricing?.[cs.categoryLabel]?.price ?? seats[0].price;
                    return sum + price * cs.quantity;
                }
                return sum;
            }, 0);
        }
        return selectedSeats.reduce((total, seat) => total + seat.price, 0);
    };

    const calculateBreakdownData = (): OrderBreakdown => {
        const subtotal = calculateSubtotal();
        const ticketCount = isSequentialMode
            ? categorySelections.reduce((s, cs) => s + cs.quantity, 0)
            : selectedSeats.length;
        if (event?.isFree) return { subtotal: 0, platformFee: 0, taxAmount: 0, total: 0 };
        return calculateBreakdown({
            subtotal,
            ticketCount,
            eventType: event?.eventType ?? 'SEAT_SELECTION',
            feePaidBy: feeConfig?.feePaidBy ?? event?.feePaidBy ?? 'ATTENDEE',
            taxPaidBy: feeConfig?.taxPaidBy ?? event?.taxPaidBy ?? 'ATTENDEE',
            taxRatePercent: feeConfig?.taxRatePercent ?? event?.taxRatePercent ?? 0,
        });
    };

    const calculateTotal = () => calculateBreakdownData().total || calculateSubtotal();

    const getSeatColor = (seat: Seat, isSelected: boolean) => {
        if (seat.status === 'SOLD') return '!bg-neutral-900 border-2 border-red-500/20 cursor-not-allowed opacity-60';
        if (seat.status === 'LOCKED' && seat.lockToken !== lockToken) return '!bg-neutral-800 border-2 border-red-500/10 cursor-not-allowed opacity-50';

        // Ensure selected state ALWAYS overrides other colors to be pure white
        if (isSelected) return '!bg-white text-black ring-2 ring-white/30 z-50 shadow-[0_0_8px_rgba(255,255,255,0.6)]';

        // In sequential mode, dim seats whose section is disabled for the current category
        if (isSequentialMode && currentPickEntry && !isAdminMode) {
            const venueSections = (event?.sections || []) as SeatingSection[];
            const sectionCfg = venueSections.find(s => s.name === seat.type);
            if (sectionCfg?.categoryPricing && sectionCfg.categoryPricing[currentPickEntry.categoryLabel]?.enabled === false) {
                return '!bg-neutral-800/40 cursor-not-allowed opacity-20';
            }
        }

        const section = event?.sections?.find((s: any) => s.name === seat.type);
        if (section) return 'hover:opacity-80';

        return 'bg-secondary text-secondary-foreground hover:bg-secondary/80';
    };

    const getSeatButtonStyle = (seat: Seat, isSelected: boolean) => {
        // Clear any inline background color if the seat is selected, sold, or locked by someone else
        if (seat.status === 'SOLD' || (seat.status === 'LOCKED' && seat.lockToken !== lockToken) || isSelected) return {};

        const section = event?.sections?.find((s: any) => s.name === seat.type);
        if (section) return { backgroundColor: section.color };
        return {};
    };

    const getSeatTextColor = (seat: Seat, isSelected: boolean) => {
        if (isSelected) return 'text-black';
        if (seat.status === 'SOLD' || (seat.status === 'LOCKED' && seat.lockToken !== lockToken)) return 'text-white/30';

        const section = event?.sections?.find((s: any) => s.name === seat.type);
        if (section?.color) {
            const hex = section.color.replace('#', '');
            const r = parseInt(hex.substr(0, 2), 16);
            const g = parseInt(hex.substr(2, 2), 16);
            const b = parseInt(hex.substr(4, 2), 16);
            const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
            return yiq >= 128 ? 'text-black' : 'text-white';
        }

        return 'text-secondary-foreground';
    };

    // Auto-Close Checkout on Expiry
    useEffect(() => {
        if (showCheckout && isExpired) {
            setShowCheckout(false);

            // Optimistically release them in UI so they can be booked by others (or re-selected)
            setSeatMap(prev => {
                const next = { ...prev };
                selectedSeats.forEach(s => {
                    if (next[s.id]) {
                        next[s.id] = { ...next[s.id], status: 'AVAILABLE', lockToken: null };
                    }
                });
                return next;
            });

            setSelectedSeats([]);
            setRequiredTickets(null);
            // Reset category-specific state so the map is clean for a fresh selection
            setCategorySelections([]);
            setPickQueue([]);
            setPickingIndex(0);
            setSeatsByCat({});
            setShowExpiryDialog(true);
            clearLockState();
        }
    }, [isExpired, showCheckout, clearLockState, selectedSeats, setSeatMap]);

    // Auto-Restore Checkout State on Browser Refresh
    useEffect(() => {
        if (loading || !lockToken || selectedSeats.length > 0) return;

        // Find seats in the real-time map that belong to our active local token
        const myLockedSeats = Object.values(seatMap).filter(seat => seat.lockToken === lockToken);

        if (myLockedSeats.length > 0) {
            setSelectedSeats(myLockedSeats);
            setRequiredTickets(myLockedSeats.length);
            setIsQuantityDialogOpen(false);
            setShowCheckout(true);
        }
    }, [loading, lockToken, seatMap, selectedSeats.length]);

    if (loading) return (
        <div className="flex justify-center items-center h-screen bg-black">
            <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
        </div>
    );

    const handleLockAndSecure = async () => {
        setLockError(null);
        setIsLocking(true);

        setSeatMap(prev => {
            const next = { ...prev };
            selectedSeats.forEach(s => {
                next[s.id] = { ...s, status: 'LOCKED', lockToken: lockToken || 'optimistic' };
            });
            return next;
        });

        try {
            const { lockToken: newToken, expiresAt, updatedSeats } = await seatService.lockSeats(
                selectedSeats.map(s => s.id),
                lockToken
            );

            setLockToken(newToken);
            setLockExpiry(expiresAt);
            localStorage.setItem(`lockToken_${eventId}`, newToken);
            localStorage.setItem(`lockExpiry_${eventId}`, expiresAt.toString());

            // Explicitly update local state with server response (which includes Redis success)
            setSeatMap(prev => {
                const next = { ...prev };
                updatedSeats.forEach((s: Seat) => { next[s.id] = s; });
                return next;
            });

            setShowCheckout(true);
        } catch (err: any) {
            // Optimistically mark these specific seats as occupied by someone else 
            // so they turn grey and are unclickable immediately
            setSeatMap(prev => {
                const next = { ...prev };
                selectedSeats.forEach(s => {
                    next[s.id] = { ...s, status: 'LOCKED', lockToken: 'taken_by_other' };
                });
                return next;
            });
            setLockError(err.message || "Some of these seats are no longer available. Please select different seats.");
            setSelectedSeats([]);
        } finally {
            setIsLocking(false);
        }
    };

    return (
        <div className="flex flex-col items-center gap-12 px-2 py-8 sm:p-8 min-h-screen bg-black text-white selection:bg-emerald-500/30 pb-32 relative overflow-hidden">

            <TicketQuantityDialog
                isOpen={isQuantityDialogOpen}
                initialQuantity={requiredTickets || 0}
                categories={(event?.ticketCategories || []) as TicketCategory[]}
                currentSelections={categorySelections.length > 0 ? categorySelections : undefined}
                onSelectQuantity={(totalSeats, catSels) => {
                    const seatNeeded = totalSeats;
                    if (seatNeeded !== requiredTickets) {
                        setRequiredTickets(seatNeeded || null);
                        setSelectedSeats([]);
                    }
                    const cats = catSels || [];
                    setCategorySelections(cats);
                    // Build pick queue: only requiresSeat categories
                    const queue = cats
                        .filter(c => c.requiresSeat && c.quantity > 0)
                        .map(c => ({ ...c, needed: c.quantity }));
                    setPickQueue(queue);
                    setPickingIndex(0);
                    setSeatsByCat({});
                    setIsQuantityDialogOpen(false);
                }}
            />

            <Dialog open={!isAdminMode && showCheckout} onOpenChange={setShowCheckout}>
                <DialogContent
                    // @ts-ignore
                    onOpenChange={setShowCheckout}
                    hideCloseButton={true}
                    className="sm:max-w-[700px] w-[95vw] bg-neutral-950 border-neutral-800 p-8 shadow-2xl"
                >
                    <DialogHeader className="mb-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <DialogTitle className="text-3xl font-black tracking-tight text-white italic text-left">SECURE YOUR SEATS</DialogTitle>
                                <DialogDescription className="text-gray-500 font-medium uppercase tracking-widest text-[10px] text-left">
                                    Finalizing {selectedSeats.length} ticket(s) ({selectedSeats.map(s => {
                                        const validRowIndex = validRows.indexOf(s.row);
                                        const rowLabel = validRowIndex >= 0 ? String.fromCharCode(65 + validRowIndex) : "";
                                        return `${rowLabel}${s.col}`;
                                    }).join(", ")}) • Total ${calculateTotal()}
                                </DialogDescription>
                            </div>
                            {timeLeft !== null && (
                                <div className={cn(
                                    "flex flex-col items-end gap-1 px-4 py-2 rounded-xl border transition-colors",
                                    isExpired ? "bg-red-500/10 border-red-500/30" 
                                    : isUnderOne ? "bg-red-500/10 border-red-500/30" 
                                    : "bg-white/5 border-white/10",
                                    (isUnderThirty || isExpired) && "animate-pulse"
                                )}>
                                    <span className={cn(
                                        "text-[8px] font-black tracking-widest uppercase",
                                        (isExpired || isUnderOne) ? "text-red-400" : "text-gray-500"
                                    )}>EXPIRES</span>
                                    <span className={cn(
                                        "text-xl font-black tabular-nums transition-colors duration-300",
                                        isExpired ? "text-red-500" 
                                        : isUnderOne ? "text-red-500" 
                                        : "text-emerald-500"
                                    )}>{isExpired ? "0:00" : timeLeft}</span>
                                </div>
                            )}
                        </div>
                    </DialogHeader>
                    <CheckoutForm
                        selectedSeats={selectedSeats}
                        total={calculateTotal()}
                        breakdown={calculateBreakdownData()}
                        taxRatePercent={feeConfig?.taxRatePercent ?? event?.taxRatePercent ?? 0}
                        lockToken={lockToken}
                        isFree={!!event?.isFree}
                        hasGateway={event?.hasGateway !== false}
                        sections={event?.sections || []}
                        ticketSelections={isSequentialMode ? buildTicketSelections() : buildTicketSelections()}
                        faqs={faqs}
                        refundable={refundable}
                        onExtendTimer={(newExpiry) => {
                            setLockExpiry(newExpiry);
                            localStorage.setItem(`lockExpiry_${eventId}`, newExpiry.toString());
                        }}
                        onCancel={() => {
                            setShowCheckout(false);
                            if (lockToken) {
                                fetch('/api/seats/unlock', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ lockToken })
                                });
                                localStorage.removeItem(`lockToken_${eventId}`);
                                localStorage.removeItem(`lockExpiry_${eventId}`);
                                setLockToken(null);
                                setLockExpiry(null);
                            }

                            // Optimistically release them in UI so they can be booked by others (or re-selected)
                            setSeatMap(prev => {
                                const next = { ...prev };
                                selectedSeats.forEach(s => {
                                    if (next[s.id]) {
                                        next[s.id] = { ...next[s.id], status: 'AVAILABLE', lockToken: null };
                                    }
                                });
                                return next;
                            });
                            setSelectedSeats([]);
                        }}
                        onSuccess={(orderId) => {
                            setSuccessOrderData({
                                seats: [...selectedSeats],
                                total: calculateTotal()
                            });
                            setOrderId(orderId);
                            setShowCheckout(false);
                            setShowSuccess(true);
                            clearLockState();
                        }}
                    />
                </DialogContent>
            </Dialog>

            <PaymentSuccessDialog
                open={showSuccess}
                onOpenChange={(open) => {
                    setShowSuccess(open);
                    if (!open) {
                        // Once they close the success screen, reset everything
                        setSelectedSeats([]);
                        setRequiredTickets(null);
                        setIsQuantityDialogOpen(true);
                        setSuccessOrderData(null);
                        setOrderId('');
                    }
                }}
                orderId={orderId}
                event={event}
                selectedSeats={successOrderData?.seats || []}
                total={successOrderData?.total || 0}
            />

            <AdminReservationDialog
                open={isAdminMode && showCheckout}
                onOpenChange={setShowCheckout}
                selectedSeats={selectedSeats}
                eventId={eventId}
                onSuccess={() => {
                    setShowCheckout(false);
                    setSelectedSeats([]);
                }}
            />

            {/* Level Selector */}
            {levels.length > 1 && (
                <div className="w-full max-w-md px-4 shrink-0 transition-all duration-500 animate-in fade-in slide-in-from-top-4">
                    <div className="flex gap-1 p-1 bg-neutral-900/50 backdrop-blur-md rounded-2xl border border-neutral-800 w-fit mx-auto shadow-xl">
                        {levels.map(level => (
                            <Button
                                key={level}
                                size="sm"
                                variant="ghost"
                                onClick={() => setCurrentLevel(level)}
                                className={cn(
                                    "rounded-xl text-[10px] font-black uppercase tracking-widest transition-all px-6 h-10",
                                    currentLevel === level ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20" : "text-gray-500 hover:text-white"
                                )}
                            >
                                {level}
                            </Button>
                        ))}
                    </div>
                </div>
            )
            }

            {/* Sequential Category Picking Banner */}
            {isSequentialMode && !isAdminMode && currentPickEntry && (
                <div className="w-full max-w-2xl animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex flex-col gap-1 px-5 py-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl">
                        <div className="flex items-center gap-3">
                            <span className="text-[9px] font-black tracking-[0.25em] uppercase text-emerald-500/70">
                                Step {pickingIndex + 1} of {pickQueue.length}
                            </span>
                            <div className="flex gap-1 ml-auto">
                                {pickQueue.map((q, qi) => (
                                    <div key={qi} className={cn(
                                        "w-2 h-2 rounded-full transition-colors",
                                        qi < pickingIndex ? "bg-emerald-500" :
                                        qi === pickingIndex ? "bg-emerald-400 ring-2 ring-emerald-400/30" :
                                        "bg-neutral-700"
                                    )} />
                                ))}
                            </div>
                        </div>
                        <p className="text-sm font-black text-white leading-tight">
                            Selecting seats for: <span className="text-emerald-400">{currentPickEntry.categoryLabel}</span>
                        </p>
                        <p className="text-[10px] text-gray-500">
                            {seatsPickedForCurrentCat} of {seatsNeededForCurrentCat} seat{seatsNeededForCurrentCat !== 1 ? 's' : ''} selected
                            {currentPickEntry.ageHint && ` · ${currentPickEntry.ageHint}`}
                        </p>
                    </div>
                </div>
            )}

            {/* Overflow Container */}
            <div className="w-full overflow-x-auto pb-8 custom-scrollbar select-none relative animate-in fade-in zoom-in-95 duration-700">
                <div className="flex flex-col gap-1.5 sm:gap-2 relative w-max mx-auto pb-32 pt-8 sm:pt-16">
                    
                    {/* Stage Screen (Now scrolls with seats!) */}
                    <div className="w-full flex flex-col items-center mb-12 sm:mb-16">
                        <div className="w-[80%] max-w-3xl relative px-4">
                            <div className="absolute inset-0 bg-emerald-500/10 blur-[60px] rounded-full"></div>
                            <div className="w-full h-1.5 sm:h-2 bg-gradient-to-r from-transparent via-emerald-500 to-transparent rounded-full shadow-[0_0_30px_rgba(16,185,129,0.5)]"></div>
                            <div className="mt-4 text-center font-black tracking-[0.4em] sm:tracking-[0.8em] text-emerald-500/60 text-[8px] sm:text-[10px] uppercase italic">
                                SCREEN THIS WAY
                            </div>
                        </div>
                    </div>

                    {/* Column Header Row */}
                    <div className="flex sticky top-0 z-40 bg-[#0c0c0c]/90 backdrop-blur-md pt-2 pb-2 -mt-2">
                        {/* Empty space above the row labels (including margin) */}
                        <div className="w-8 sm:w-14 shrink-0 mr-1.5 sm:mr-3" />
                        {Array.from({ length: maxCol }).map((_, cIdx) => (
                            <div key={`colhead-${cIdx}`} className="w-5 shrink-0 flex items-center justify-center text-[9px] font-light text-gray-500 mr-1">
                                {cIdx + 1}
                            </div>
                        ))}
                    </div>

                        {Array.from({ length: (maxRow || 0) }).map((_, rIdx) => {
                            const r = rIdx + 1;
                            const validRowIndex = validRows.indexOf(r);
                            const rowSeats = filteredSeats.filter(s => s.row === r);
                            const rowLabel = rowSeats[0]?.rowLabel || (validRowIndex >= 0 ? String.fromCharCode(65 + validRowIndex) : "");

                            return (
                                <div key={`row-${r}`} className="flex items-center">
                                    {/* Row Header (A, B, C...) - Sticky Left */}
                                    <div className="sticky left-0 z-30 flex items-center justify-center text-xs font-light text-gray-500 bg-[#0c0c0c]/90 backdrop-blur-md border-r border-neutral-800/50 shadow-[4px_0_10px_rgba(0,0,0,0.5)] rounded-r-lg w-10 sm:w-14 h-5 shrink-0 mr-1.5 sm:mr-3">
                                        {rowLabel}
                                    </div>

                                    {/* Row Seats */}
                                    {Array.from({ length: maxCol }).map((_, cIdx) => {
                                        const c = cIdx + 1;
                                        const seat = filteredSeats.find(s => s.row === r && s.col === c);
                                        const baseSeat = currentLevel !== BASE_LEVEL ? baseSeats.find(s => s.row === r && s.col === c) : null;
                                        const isSelected = seat ? selectedSeats.find((s) => s.id === seat.id) : false;

                                        if (!seat && !baseSeat) return <div key={`empty-${r}-${c}`} className="w-5 h-5 shrink-0 mr-1 opacity-0" />;

                                        // Ghost seat rendering for Main Floor base layer
                                        if (!seat && baseSeat) {
                                            const section = event?.sections?.find((s: any) => s.name === baseSeat.type);
                                            return (
                                                <div
                                                    key={`ghost-${baseSeat.id}`}
                                                    className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center border border-white/5 opacity-10 grayscale pointer-events-none mr-1"
                                                    style={section ? { backgroundColor: section.color } : { backgroundColor: '#222' }}
                                                />
                                            );
                                        }

                                        if (!seat) return <div key={`empty-${r}-${c}`} className="w-5 h-5 shrink-0 mr-1 opacity-0" />;

                                        return (
                                            <button
                                                key={seat.id}
                                                className={cn(
                                                    "w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition-all duration-300 transform mr-1",
                                                    isSelected ? "z-40 scale-110" : "hover:scale-125 hover:z-40",
                                                    "focus:outline-none focus:ring-2 focus:ring-emerald-500/50 relative",
                                                    getSeatColor(seat, !!isSelected)
                                                )}
                                                style={getSeatButtonStyle(seat, !!isSelected)}
                                                onClick={() => toggleSeat(seat)}
                                                disabled={(!isAdminMode && seat.status === 'SOLD') || (!isAdminMode && seat.status === 'LOCKED' && seat.lockToken !== lockToken)}
                                                title={`Row ${rowLabel} - Seat ${c} (${currentLevel})`}
                                            >
                                                <span className={cn(
                                                    "text-[9px] font-light uppercase",
                                                    getSeatTextColor(seat, !!isSelected)
                                                )}>
                                                    {c}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </div>
                </div>

            {/* Floating Selection Bar Container */}
            {
                mounted && (requiredTickets || categorySelections.length > 0 || (isAdminMode && selectedSeats.length > 0)) && !showCheckout && createPortal(
                    <div className="fixed bottom-8 inset-x-0 z-[200] pointer-events-none flex flex-col items-center gap-3 px-4">
                        {/* Integrated Timer */}
                        {timeLeft !== null && (
                            <div className="pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className={cn(
                                    "flex items-center justify-center gap-3 px-6 py-2 backdrop-blur-xl rounded-full shadow-2xl ring-1 transition-colors duration-300",
                                    (isExpired || isUnderOne) ? "bg-red-950/90 border border-red-500/50 ring-red-500/20" 
                                    : "bg-neutral-900/90 border border-emerald-500/30 ring-white/5",
                                    isUnderThirty && !isExpired && "animate-pulse"
                                )}>
                                    <div className="relative flex items-center justify-center">
                                        <Timer className={cn("w-3.5 h-3.5 animate-pulse", (isExpired || isUnderOne) ? "text-red-500" : "text-emerald-500")} />
                                        <div className={cn("absolute inset-0 blur-lg rounded-full", (isExpired || isUnderOne) ? "bg-red-500/20" : "bg-emerald-500/20")} />
                                    </div>
                                    <div className="flex items-center justify-center gap-2">
                                        <span className={cn("text-[9px] font-black tracking-[0.2em] uppercase leading-none", (isExpired || isUnderOne) ? "text-red-400/80" : "text-gray-500")}>SECURE YOUR SEATS IN</span>
                                        <span className={cn("text-base font-black tabular-nums tracking-tight leading-none", (isExpired || isUnderOne) ? "text-red-500" : "text-white")}>{timeLeft}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div
                            className={cn(
                                "pointer-events-auto w-full sm:w-max max-w-[95vw] h-auto sm:h-16 bg-emerald-500 text-black rounded-[2.5rem] sm:rounded-full flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 p-4 sm:pl-8 sm:pr-2 shadow-[0_20px_50px_-10px_rgba(16,185,129,0.6)]",
                                "animate-in fade-in slide-in-from-bottom-10 duration-700",
                                "transition-[transform,opacity] hover:scale-105 active:scale-95"
                            )}
                        >
                            <div className="flex justify-between items-center gap-4 sm:gap-8 w-full sm:w-auto px-2 sm:px-0">
                                <div className="flex items-center gap-2 sm:gap-4">
                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                        <span className="text-xl sm:text-2xl font-black italic tracking-tighter whitespace-nowrap leading-none">
                                            {selectedSeats.length} {isAdminMode ? '' : <span className="text-base sm:text-lg text-emerald-900">/ {requiredTickets}</span>}
                                        </span>
                                        <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-wider opacity-60 leading-none sm:leading-tight">
                                            SEATS<br className="sm:hidden" /> SELECTED
                                        </span>
                                    </div>
                                    {!isAdminMode && (
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-8 w-8 sm:h-10 sm:w-10 rounded-full border-black/20 bg-black/10 hover:bg-black/80 text-black hover:text-emerald-400 transition-all p-0 shadow-sm hover:shadow-md shrink-0"
                                            onClick={() => setIsQuantityDialogOpen(true)}
                                            title="Edit Quantity"
                                        >
                                            <Pencil className="h-3 w-3 sm:h-4 sm:w-4" />
                                        </Button>
                                    )}
                                </div>
                                <div className="h-6 w-[1px] bg-black/10"></div>
                                <div className="flex items-center gap-1">
                                    <span className="text-[14px] sm:text-[16px] font-black uppercase tracking-wider opacity-60 leading-none">$</span>
                                    <span className="text-xl sm:text-2xl font-black tracking-tighter leading-none">{calculateTotal()}</span>
                                </div>
                            </div>
                            <Button
                                onClick={() => isAdminMode ? setShowCheckout(true) : handleLockAndSecure()}
                                disabled={
                                    isLocking ||
                                    selectedSeats.length === 0 ||
                                    (!isAdminMode && !event?.isFree && event?.hasGateway === false) ||
                                    (!isAdminMode && isSequentialMode && selectedSeats.length !== requiredTickets) ||
                                    (!isAdminMode && !isSequentialMode && selectedSeats.length !== requiredTickets) ||
                                    (!isAdminMode && categorySelections.length > 0 && (requiredTickets ?? 0) === 0)
                                }
                                className="h-12 w-full sm:w-auto px-10 rounded-2xl sm:rounded-full bg-black text-white hover:bg-neutral-900 font-black text-xs uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLocking ? (
                                    <Loader2 className="h-4 w-4 animate-spin mx-auto text-emerald-500" />
                                ) : (
                                    isAdminMode ? "RESERVE SEATS" : event?.isFree ? "RESERVE FREE TICKETS" : "PAY & SECURE TICKETS"
                                )}
                            </Button>
                        </div>
                    </div>,
                    document.body
                )
            }

            <StatusDialog
                open={showStrandedConfirm}
                // @ts-ignore
                onOpenChange={setShowStrandedConfirm}
                type="confirm"
                title="Leave a single seat?"
                description="Your current selection leaves a single empty seat next to it. To help us maximize the experience for all fans, would you mind shifting your selection to not leave a gap?"
                cancelLabel="Yes, keep this spot"
                confirmLabel="Let me pick another spot"
                onConfirm={() => setShowStrandedConfirm(false)}
                onCancelClick={() => {
                    setSelectedSeats([...pendingStrandedSelection.base, ...pendingStrandedSelection.seats]);
                    setShowStrandedConfirm(false);
                }}
            />

            <StatusDialog
                open={!!lockError}
                // @ts-ignore
                onOpenChange={(isOpen: boolean) => { if (!isOpen) setLockError(null); }}
                type="error"
                title="Seats Unavailable"
                description={lockError || "Some of these seats are no longer available. Please select different seats."}
                confirmLabel="Select Different Seats"
                onConfirm={() => setLockError(null)}
            />

            <StatusDialog
                open={showExpiryDialog}
                // @ts-ignore
                onOpenChange={(isOpen) => {
                    setShowExpiryDialog(isOpen);
                    if (!isOpen) {
                        refreshSeats();
                        setIsQuantityDialogOpen(true);
                    }
                }}
                type="warning"
                title="Time Expired"
                description="Your time to secure these seats has expired. They have been released back to the pool."
                confirmLabel="Select Again"
                onConfirm={() => {
                    setShowExpiryDialog(false);
                    refreshSeats();
                    setIsQuantityDialogOpen(true);
                }}
            />
        </div>
    );
}
