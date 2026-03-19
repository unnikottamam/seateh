"use client"

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Timer, Pencil } from 'lucide-react';
import CheckoutForm from './CheckoutForm';
import TicketQuantityDialog from './TicketQuantityDialog';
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

export interface SeatingMapProps {
    eventId: string;
    isAdminMode?: boolean;
}

export default function SeatingMap({ eventId, isAdminMode = false }: SeatingMapProps) {
    const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
    const [currentLevel, setCurrentLevel] = useState('Main Floor');
    const [showCheckout, setShowCheckout] = useState(false);

    // Ticket Quantity State
    const [requiredTickets, setRequiredTickets] = useState<number | null>(null);
    const [isQuantityDialogOpen, setIsQuantityDialogOpen] = useState(!isAdminMode);
    const [mounted, setMounted] = useState(false);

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
        clearLockState
    } = useRealtimeSeats(eventId);

    const allSeats = Object.values(seatMap);
    const levels = allSeats
        .map(s => s.level || 'Main Floor')
        .filter((value, index, self) => self.indexOf(value) === index);
    const filteredSeats = allSeats.filter(s => (s.level || 'Main Floor') === currentLevel);

    const maxRow = Math.max(...filteredSeats.map(s => s.row), 0);
    const maxCol = Math.max(...filteredSeats.map(s => s.col), 0);

    const validRows = Array.from({ length: maxRow || 0 })
        .map((_, i) => i + 1)
        .filter(r => filteredSeats.some(s => s.row === r));

    const toggleSeat = (seat: Seat) => {
        if (seat.status === 'SOLD') return;
        if (!requiredTickets && !isAdminMode) return; // Must select quantity first in public mode

        const isSelected = selectedSeats.find((s) => s.id === seat.id);

        // Deselecting a currently selected seat
        if (isSelected) {
            setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
            return;
        }

        if (isAdminMode) {
            // Admins can just click anywhere to build their list
            setSelectedSeats([...selectedSeats, seat]);
            return;
        }

        // If they already have the required amount and click a NEW seat, clear and start over
        if (selectedSeats.length === requiredTickets) {
            attemptContiguousSelection(seat, []);
            return;
        }

        // Otherwise, add to current selection (trying to grab a block if possible, or just the one if they are manually picking)
        // If they haven't selected ANY seats yet, try to grab a full block
        if (selectedSeats.length === 0 && requiredTickets! > 1) {
            attemptContiguousSelection(seat, []);
            return;
        }

        // Enforce limit strictly for manual individual clicks appending to a partial list
        if (selectedSeats.length >= requiredTickets!) return;

        setSelectedSeats([...selectedSeats, seat]);
    };

    const attemptContiguousSelection = (clickedSeat: Seat, currentSelectionBase: Seat[]) => {
        // 1. Gather all currently available seats in the same row
        const availableInRow = filteredSeats.filter(s =>
            s.row === clickedSeat.row &&
            s.status !== 'SOLD' &&
            !(s.status === 'LOCKED' && s.lockToken !== lockToken)
        ).sort((a, b) => a.col - b.col);

        // Not enough seats in the whole row? Just grab the single clicked seat.
        if (availableInRow.length < requiredTickets!) {
            setSelectedSeats([...currentSelectionBase, clickedSeat]);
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
        if (segmentLength < requiredTickets!) {
            setSelectedSeats([...currentSelectionBase, clickedSeat]);
            return;
        }

        // 3. Evaluate all potential blocks of size `requiredTickets` that contain the clicked seat
        const scoredBlocks: any[] = [];

        // Window can start anywhere from (clickedSeat.col - requiredTickets + 1) up to clickedSeat.col
        const minStartCol = Math.max(segmentStart, clickedSeat.col - requiredTickets! + 1);
        const maxStartCol = Math.min(clickedSeat.col, segmentEnd - requiredTickets! + 1);

        for (let startCol = minStartCol; startCol <= maxStartCol; startCol++) {
            const endCol = startCol + requiredTickets! - 1;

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
            setSelectedSeats([...currentSelectionBase, clickedSeat]);
            return;
        }

        // 4. Sort blocks by score descending
        scoredBlocks.sort((a, b) => b.score - a.score);
        const bestOption = scoredBlocks[0];

        // 5. If the best option is STILL unsafe, they are forcing a stranded seat
        if (!bestOption.isSafe) {
            setPendingStrandedSelection({ seats: bestOption.block, base: currentSelectionBase });
            setShowStrandedConfirm(true);
            return;
        }

        // 6. Otherwise, safe block found. Select it!
        setSelectedSeats([...currentSelectionBase, ...bestOption.block]);
    };

    const calculateTotal = () => {
        return selectedSeats.reduce((total, seat) => total + seat.price, 0);
    };

    const getSeatColor = (seat: Seat, isSelected: boolean) => {
        if (seat.status === 'SOLD') return '!bg-neutral-900 !border !border-neutral-800 cursor-not-allowed opacity-50';
        if (seat.status === 'LOCKED' && seat.lockToken !== lockToken) return '!bg-neutral-800 cursor-not-allowed opacity-50';

        // Ensure selected state ALWAYS overrides other colors to be pure white
        if (isSelected) return '!bg-white text-black ring-2 ring-white/30 z-50 shadow-[0_0_8px_rgba(255,255,255,0.6)]';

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

    // Auto-Close Checkout on Expiry
    useEffect(() => {
        if (showCheckout && timeLeft === '0:00') {
            setShowCheckout(false);
            setSelectedSeats([]);
            setRequiredTickets(null);
            setIsQuantityDialogOpen(true);
            setShowExpiryDialog(true);
        }
    }, [timeLeft, showCheckout]);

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
        <div className="flex flex-col items-center gap-12 px-2 py-8 sm:p-8 min-h-screen bg-black text-white selection:bg-emerald-500/30 pb-32">

            <TicketQuantityDialog
                isOpen={isQuantityDialogOpen}
                initialQuantity={requiredTickets || 0}
                onSelectQuantity={(qty) => {
                    if (qty !== requiredTickets) {
                        setRequiredTickets(qty);
                        // Only clear selections if the actual quantity changed
                        setSelectedSeats([]);
                    }
                    setIsQuantityDialogOpen(false);
                }}
            />

            <Dialog open={!isAdminMode && showCheckout} onOpenChange={setShowCheckout}>
                <DialogContent
                    // @ts-ignore
                    onOpenChange={setShowCheckout}
                    hideCloseButton={true}
                    className="sm:max-w-[700px] w-[95vw] max-h-[90vh] overflow-y-auto bg-neutral-950 border-neutral-800 p-8 shadow-2xl"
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
                                    (timeLeft === '0:00' || timeLeft.includes('-')) ? "bg-red-500/10 border-red-500/30 animate-pulse" : "bg-white/5 border-white/10"
                                )}>
                                    <span className={cn(
                                        "text-[8px] font-black tracking-widest uppercase",
                                        (timeLeft === '0:00' || timeLeft.includes('-')) ? "text-red-400" : "text-gray-500"
                                    )}>EXPIRES</span>
                                    <span className={cn(
                                        "text-xl font-black tabular-nums",
                                        (timeLeft === '0:00' || timeLeft.includes('-')) ? "text-red-500" : "text-emerald-500"
                                    )}>{timeLeft === '0:00' ? "0:00" : timeLeft}</span>
                                </div>
                            )}
                        </div>
                    </DialogHeader>
                    <CheckoutForm
                        selectedSeats={selectedSeats}
                        total={calculateTotal()}
                        lockToken={lockToken}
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
                        onSuccess={() => {
                            setShowCheckout(false);
                            setSelectedSeats([]);
                            clearLockState();
                        }}
                    />
                </DialogContent>
            </Dialog>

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

            {/* Stage Screen */}
            <div className="w-full max-w-6xl px-1 sm:px-4 flex flex-col items-center gap-16 transition-all duration-700 animate-in fade-in zoom-in-95">
                <div className="w-full max-w-3xl relative px-4">
                    <div className="absolute inset-0 bg-emerald-500/10 blur-[100px] rounded-full"></div>
                    <div className="w-full h-2 bg-gradient-to-r from-transparent via-emerald-500 to-transparent rounded-full shadow-[0_0_30px_rgba(16,185,129,0.5)]"></div>
                    <div className="mt-4 text-center font-black tracking-[0.4em] sm:tracking-[0.8em] text-emerald-500/60 text-[8px] sm:text-[10px] uppercase italic">
                        SCREEN THIS WAY
                    </div>
                </div>

                {/* Seating Grid Container with Horizontal Scroll */}
                <div className="w-full overflow-x-auto pb-8 custom-scrollbar select-none relative">
                    <div
                        className="grid gap-[2px] sm:gap-[4px] mx-auto w-fit px-1.5 py-4 sm:p-8 bg-neutral-900/20 border border-neutral-800/30 rounded-[2rem] sm:rounded-[3rem] backdrop-blur-sm shadow-inner"
                        style={{ gridTemplateColumns: `40px repeat(${maxCol}, minmax(1.5rem, 2rem))` }}
                    >
                        {/* Grid Body with Row Headers */}
                        {Array.from({ length: (maxRow || 0) }).map((_, rIdx) => {
                            const r = rIdx + 1;
                            const validRowIndex = validRows.indexOf(r);
                            const rowSeats = filteredSeats.filter(s => s.row === r);
                            const rowLabel = rowSeats[0]?.rowLabel || (validRowIndex >= 0 ? String.fromCharCode(65 + validRowIndex) : "");

                            return (
                                <React.Fragment key={`row-${r}`}>
                                    {/* Row Header (A, B, C...) - Sticky Left */}
                                    <div className="sticky left-0 z-30 flex items-center justify-center text-[10px] sm:text-xs font-black text-gray-500 bg-[#0c0c0c]/90 backdrop-blur-md border-r border-neutral-800/50 shadow-[4px_0_10px_rgba(0,0,0,0.5)] rounded-r-lg -ml-1.5 pl-1.5 pr-2 sm:-ml-8 sm:pl-8 sm:pr-4">
                                        {rowLabel}
                                    </div>

                                    {/* Row Seats */}
                                    {Array.from({ length: maxCol }).map((_, cIdx) => {
                                        const c = cIdx + 1;
                                        const seat = filteredSeats.find(s => s.row === r && s.col === c);
                                        const isSelected = seat ? selectedSeats.find((s) => s.id === seat.id) : false;

                                        if (!seat) return <div key={`empty-${r}-${c}`} className="w-4 h-4 sm:w-6 sm:h-6 opacity-0" />;

                                        return (
                                            <button
                                                key={seat.id}
                                                className={cn(
                                                    "w-6 h-6 sm:w-8 sm:h-8 rounded-md shrink-0 flex items-center justify-center transition-all duration-300 transform",
                                                    isSelected ? "z-40 scale-110" : "hover:scale-125 hover:z-40",
                                                    "focus:outline-none focus:ring-2 focus:ring-emerald-500/50",
                                                    getSeatColor(seat, !!isSelected)
                                                )}
                                                style={getSeatButtonStyle(seat, !!isSelected)}
                                                onClick={() => toggleSeat(seat)}
                                                disabled={(!isAdminMode && seat.status === 'SOLD') || (!isAdminMode && seat.status === 'LOCKED' && seat.lockToken !== lockToken)}
                                            >
                                                <span className={cn(
                                                    "text-[7px] sm:text-[9px] font-normal transition-all drop-shadow-md",
                                                    isSelected ? "text-black" : (!isAdminMode && seat.status === 'SOLD' || (!isAdminMode && seat.status === 'LOCKED' && seat.lockToken !== lockToken)) ? "text-neutral-600" : "text-white/90"
                                                )}>
                                                    {c}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Venue Legend */}
            <div className="w-full max-w-3xl space-y-6 mt-12 mb-20 px-4">
                <h4 className="text-sm font-black tracking-[0.2em] text-gray-400 uppercase text-center">TICKET TYPES & PRICING</h4>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-8 bg-neutral-900/30 border border-neutral-800 rounded-3xl backdrop-blur-md">
                    {event?.sections?.map((section: any) => (
                        <div key={section.name} className="flex items-center gap-3 group cursor-default">
                            <div
                                className="w-4 h-4 rounded-md group-hover:scale-110 transition-transform"
                                style={{ backgroundColor: section.color }}
                            ></div>
                            <span className="text-xs font-black uppercase tracking-tighter text-gray-400">
                                {section.name} <span className="ml-1 text-emerald-400 opacity-80">${section.price}</span>
                            </span>
                        </div>
                    ))}
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-md bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div>
                        <span className="text-xs font-black uppercase tracking-tighter text-white">SELECTED</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-md bg-neutral-900 border border-neutral-800 opacity-50"></div>
                        <span className="text-xs font-black uppercase tracking-tighter text-neutral-500">OCCUPIED</span>
                    </div>
                </div>
            </div>

            {/* Floating Selection Bar Container */}
            {
                mounted && (requiredTickets || (isAdminMode && selectedSeats.length > 0)) && createPortal(
                    <div className="fixed bottom-8 inset-x-0 z-[200] pointer-events-none flex flex-col items-center gap-3 px-4">
                        {/* Integrated Timer */}
                        {timeLeft !== null && (
                            <div className="pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="flex items-center justify-center gap-3 px-6 py-2 bg-neutral-900/90 backdrop-blur-xl border border-emerald-500/30 rounded-full shadow-2xl ring-1 ring-white/5">
                                    <div className="relative flex items-center justify-center">
                                        <Timer className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                                        <div className="absolute inset-0 bg-emerald-500/20 blur-lg rounded-full" />
                                    </div>
                                    <div className="flex items-center justify-center gap-2">
                                        <span className="text-[9px] font-black tracking-[0.2em] text-gray-500 uppercase leading-none">SECURE YOUR SEATS IN</span>
                                        <span className="text-base font-black text-white tabular-nums tracking-tight leading-none">{timeLeft}</span>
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
                            <div className="flex items-center gap-8">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-2xl font-black italic tracking-tighter">{selectedSeats.length} {isAdminMode ? '' : <span className="text-lg text-emerald-900">/ {requiredTickets}</span>}</span>
                                        <span className="text-[10px] font-black uppercase tracking-wider opacity-60">SEATS SELECTED</span>
                                    </div>
                                    {!isAdminMode && (
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-10 w-10 rounded-full border-black/20 bg-black/10 hover:bg-black/80 text-black hover:text-emerald-400 transition-all p-0 shadow-sm hover:shadow-md"
                                            onClick={() => setIsQuantityDialogOpen(true)}
                                            title="Edit Quantity"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                                <div className="h-6 w-[1px] bg-black/10"></div>
                                <div className="flex items-baseline">
                                    <span className="text-[16px] font-black uppercase tracking-wider opacity-60">$</span>
                                    <span className="text-2xl font-black tracking-tighter leading-none">{calculateTotal()}</span>
                                </div>
                            </div>
                            <Button
                                onClick={() => isAdminMode ? setShowCheckout(true) : handleLockAndSecure()}
                                disabled={(!isAdminMode && selectedSeats.length !== requiredTickets) || isLocking || selectedSeats.length === 0}
                                className="h-12 w-full sm:w-auto px-10 rounded-2xl sm:rounded-full bg-black text-white hover:bg-neutral-900 font-black text-xs uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLocking ? (
                                    <Loader2 className="h-4 w-4 animate-spin mx-auto text-emerald-500" />
                                ) : (
                                    isAdminMode ? "RESERVE SEATS" : "PAY & SECURE TICKETS"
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
                onOpenChange={setShowExpiryDialog}
                type="warning"
                title="Time Expired"
                description="Your time to secure these seats has expired. They have been released to the public pool."
                confirmLabel="Understood"
                onConfirm={() => setShowExpiryDialog(false)}
            />
        </div>
    );
}
