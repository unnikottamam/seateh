"use client"

import React, { useState, useEffect, useRef } from 'react';
import { Armchair, Loader2, Timer, User, Pencil } from 'lucide-react';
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
import { Drawer } from "@/components/ui/drawer";
import { createSupabaseBrowserClient } from '@/lib/supabase';

export default function SeatingMap({ eventId }) {
    const [seatMap, setSeatMap] = useState({});
    const [event, setEvent] = useState(null);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [hoveredByOthers, setHoveredByOthers] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [showCheckout, setShowCheckout] = useState(false);
    const [showDrawer, setShowDrawer] = useState(false);
    const [currentLevel, setCurrentLevel] = useState('Main Floor');
    const [lockToken, setLockToken] = useState(null);
    const [lockExpiry, setLockExpiry] = useState(null);
    const [lockError, setLockError] = useState(null);
    const [isLocking, setIsLocking] = useState(false);
    const [timeLeft, setTimeLeft] = useState(null);

    // Ticket Quantity State
    const [requiredTickets, setRequiredTickets] = useState(null);
    const [isQuantityDialogOpen, setIsQuantityDialogOpen] = useState(true);

    // Smart Seat Selection State
    const [showStrandedConfirm, setShowStrandedConfirm] = useState(false);
    const [pendingStrandedSelection, setPendingStrandedSelection] = useState({ seats: [], base: [] });

    // Supabase client
    const supabase = createSupabaseBrowserClient();
    const channelRef = useRef(null);

    // Initialize Supabase subscription and Fetch initial data
    useEffect(() => {
        if (!eventId) return;

        // 1. Subscribe to Realtime Changes
        const channel = supabase.channel(`event-${eventId}`, {
            config: {
                broadcast: { self: false },
            },
        });

        channel
            // Ephemeral Hover State (Broadcast)
            .on('broadcast', { event: 'seat-hover' }, ({ payload }) => {
                setHoveredByOthers(prev => {
                    const next = new Set(prev);
                    if (payload.status === 'on') next.add(payload.seatId);
                    else next.delete(payload.seatId);
                    return next;
                });
            })
            // Persistent DB State (Postgres Changes)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'seats',
                    filter: `event_id=eq.${eventId}`,
                },
                (payload) => {
                    const seat = payload.new;
                    // Normalize snake_case from DB to camelCase for app
                    const normalized = {
                        id: seat.id,
                        eventId: seat.event_id,
                        row: seat.row,
                        col: seat.col,
                        level: seat.level,
                        type: seat.type,
                        price: Number(seat.price),
                        status: seat.status,
                        lockToken: seat.lock_token,
                        orderId: seat.order_id,
                    };

                    setSeatMap(prev => ({
                        ...prev,
                        [seat.id]: normalized
                    }));
                }
            )
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    console.log('Connected to Supabase Realtime');
                }
            });

        channelRef.current = channel;

        // 2. Initial Data Fetch
        async function fetchData(isInitial = false) {
            try {
                const [seatsRes, eventRes] = await Promise.all([
                    fetch(`/api/seats?eventId=${eventId}`),
                    fetch(`/api/events/${eventId}`)
                ]);

                if (seatsRes.ok) {
                    const data = await seatsRes.json();
                    const fetchedSeats = Array.isArray(data) ? data : [];
                    const newSeatMap = fetchedSeats.reduce((acc, seat) => {
                        acc[seat.id] = seat;
                        return acc;
                    }, {});

                    // Restore lock token from localStorage on initial load
                    let activeToken = lockToken;
                    if (isInitial && !activeToken) {
                        const saved = localStorage.getItem(`lockToken_${eventId}`);
                        const savedExpiry = localStorage.getItem(`lockExpiry_${eventId}`);
                        if (saved) {
                            activeToken = saved;
                            setLockToken(saved);
                            if (savedExpiry) setLockExpiry(parseInt(savedExpiry));
                        }
                    }

                    // Selection Sync check
                    setSeatMap(prevMap => {
                        setSelectedSeats(currentSelected => {
                            if (isInitial && activeToken && currentSelected.length === 0) {
                                const lockedSeats = fetchedSeats.filter(fs => fs.lockToken === activeToken);
                                if (lockedSeats.length === 0) {
                                    localStorage.removeItem(`lockToken_${eventId}`);
                                    localStorage.removeItem(`lockExpiry_${eventId}`);
                                    setLockToken(null);
                                    setLockExpiry(null);
                                    return [];
                                }
                                return lockedSeats;
                            }

                            // Re-validate selection against new data
                            return currentSelected.filter(sel => {
                                const latest = newSeatMap[sel.id];
                                if (!latest) return false;
                                if (latest.status === 'SOLD') return false;
                                if (latest.status === 'LOCKED' && latest.lockToken !== activeToken) return false;
                                return true;
                            });
                        });

                        if (fetchedSeats.length > 0) {
                            const availableLevels = [...new Set(fetchedSeats.map(s => s.level || 'Main Floor'))];
                            setCurrentLevel(prev => {
                                if (availableLevels.includes(prev)) return prev;
                                return availableLevels[0];
                            });
                        }
                        return newSeatMap;
                    });
                }

                if (eventRes.ok && !event) {
                    const eventData = await eventRes.json();
                    setEvent(eventData);
                }
            } catch (error) {
                console.error('Failed to load data:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchData(true);

        return () => {
            supabase.removeChannel(channel);
        };
    }, [eventId, lockToken]);

    // Countdown Timer Logic
    useEffect(() => {
        if (!lockExpiry) {
            setTimeLeft(null);
            return;
        }

        const tick = () => {
            const now = Date.now();
            const diff = lockExpiry - now;
            if (diff <= 0) {
                setTimeLeft(0);
                // Clear everything when expired
                setLockToken(null);
                setLockExpiry(null);
                setSelectedSeats([]);
                localStorage.removeItem(`lockToken_${eventId}`);
                localStorage.removeItem(`lockExpiry_${eventId}`);
                setShowCheckout(false);
            } else {
                const mins = Math.floor(diff / 60000);
                const secs = Math.floor((diff % 60000) / 1000);
                setTimeLeft(`${mins}:${secs < 10 ? '0' : ''}${secs}`);
            }
        };

        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [lockExpiry, eventId]);

    const allSeats = Object.values(seatMap);
    const levels = [...new Set(allSeats.map(s => s.level || 'Main Floor'))];
    const filteredSeats = allSeats.filter(s => (s.level || 'Main Floor') === currentLevel);

    const maxRow = Math.max(...filteredSeats.map(s => s.row), 0);
    const maxCol = Math.max(...filteredSeats.map(s => s.col), 0);

    const toggleSeat = (seat) => {
        if (seat.status === 'SOLD') return;
        if (!requiredTickets) return; // Must select quantity first

        const isSelected = selectedSeats.find((s) => s.id === seat.id);

        // Deselecting a currently selected seat
        if (isSelected) {
            setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
            return;
        }

        // If they already have the required amount and click a NEW seat, clear and start over
        if (selectedSeats.length === requiredTickets) {
            attemptContiguousSelection(seat, []);
            return;
        }

        // Otherwise, add to current selection (trying to grab a block if possible, or just the one if they are manually picking)
        // If they haven't selected ANY seats yet, try to grab a full block
        if (selectedSeats.length === 0 && requiredTickets > 1) {
            attemptContiguousSelection(seat, []);
            return;
        }

        // Enforce limit strictly for manual individual clicks appending to a partial list
        if (selectedSeats.length >= requiredTickets) return;

        setSelectedSeats([...selectedSeats, seat]);
    };

    const attemptContiguousSelection = (clickedSeat, currentSelectionBase) => {
        // 1. Gather all currently available seats in the same row
        const availableInRow = filteredSeats.filter(s =>
            s.row === clickedSeat.row &&
            s.status !== 'SOLD' &&
            !(s.status === 'LOCKED' && s.lockToken !== lockToken)
        ).sort((a, b) => a.col - b.col);

        // Not enough seats in the whole row? Just grab the single clicked seat.
        if (availableInRow.length < requiredTickets) {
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
        if (segmentLength < requiredTickets) {
            setSelectedSeats([...currentSelectionBase, clickedSeat]);
            return;
        }

        // 3. Evaluate all potential blocks of size `requiredTickets` that contain the clicked seat
        const scoredBlocks = [];

        // Window can start anywhere from (clickedSeat.col - requiredTickets + 1) up to clickedSeat.col
        const minStartCol = Math.max(segmentStart, clickedSeat.col - requiredTickets + 1);
        const maxStartCol = Math.min(clickedSeat.col, segmentEnd - requiredTickets + 1);

        for (let startCol = minStartCol; startCol <= maxStartCol; startCol++) {
            const endCol = startCol + requiredTickets - 1;

            // Extract the physical seat objects for this block
            const block = [];
            for (let c = startCol; c <= endCol; c++) {
                block.push(availableInRow.find(s => s.col === c));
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

    const handleMouseEnter = (seatId) => {
        channelRef.current?.send({
            type: 'broadcast',
            event: 'seat-hover',
            payload: { seatId, status: 'on' }
        });
    };

    const handleMouseLeave = (seatId) => {
        channelRef.current?.send({
            type: 'broadcast',
            event: 'seat-hover',
            payload: { seatId, status: 'off' }
        });
    };

    const calculateTotal = () => {
        return selectedSeats.reduce((total, seat) => total + seat.price, 0);
    };

    const getSeatColor = (seat, isSelected) => {
        if (seat.status === 'SOLD') return 'bg-white/10 cursor-not-allowed opacity-20';
        if (seat.status === 'LOCKED' && seat.lockToken !== lockToken) return 'bg-neutral-800 cursor-not-allowed opacity-40';

        // Ensure selected state ALWAYS overrides other colors with a bright !bg-sky-400 to beat inline styles if needed
        if (isSelected) return '!bg-sky-400 text-black ring-4 ring-white/30 scale-125 z-50 shadow-[0_0_15px_rgba(56,189,248,0.9)]';

        // Ephemeral Hover State (Yellow) ALWAYS overrides inline styles
        if (hoveredByOthers.has(seat.id)) return '!bg-yellow-400 text-yellow-900 scale-110 shadow-[0_0_15px_rgba(250,204,21,0.8)] z-40 transition-all duration-150';

        const section = event?.sections?.find(s => s.name === seat.type);
        if (section) return 'hover:opacity-80';

        return 'bg-secondary text-secondary-foreground hover:bg-secondary/80';
    };

    const getSeatButtonStyle = (seat, isSelected) => {
        // Clear any inline background color if the seat is selected, hovered, sold, or locked by someone else
        if (seat.status === 'SOLD' || (seat.status === 'LOCKED' && seat.lockToken !== lockToken) || isSelected || hoveredByOthers.has(seat.id)) return {};

        const section = event?.sections?.find(s => s.name === seat.type);
        if (section) return { backgroundColor: section.color };
        return {};
    };

    if (loading) return (
        <div className="flex justify-center items-center h-screen bg-black">
            <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
        </div>
    );

    const handleLockAndSecure = async () => {
        setLockError(null);
        setIsLocking(true);

        const previousMap = { ...seatMap };
        setSeatMap(prev => {
            const next = { ...prev };
            selectedSeats.forEach(s => {
                next[s.id] = { ...s, status: 'LOCKED', lockToken: lockToken || 'optimistic' };
            });
            return next;
        });

        try {
            const res = await fetch('/api/seats/lock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    seatIds: selectedSeats.map(s => s.id),
                    lockToken
                })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || 'Failed to lock seats');
            }

            const { lockToken: newToken, expiresAt, updatedSeats } = await res.json();
            setLockToken(newToken);
            setLockExpiry(expiresAt);
            localStorage.setItem(`lockToken_${eventId}`, newToken);
            localStorage.setItem(`lockExpiry_${eventId}`, expiresAt.toString());

            // Explicitly update local state with server response (which includes Redis success)
            setSeatMap(prev => {
                const next = { ...prev };
                updatedSeats.forEach(s => { next[s.id] = s; });
                return next;
            });

            setShowDrawer(false);
            setShowCheckout(true);
        } catch (err) {
            setSeatMap(previousMap);
            setLockError(err.message);
        } finally {
            setIsLocking(false);
        }
    };

    const SummaryContent = () => (
        <div className="p-8 pt-2 space-y-6">
            {timeLeft !== null && (
                <div className="flex items-center gap-3 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl animate-in fade-in slide-in-from-top-2">
                    <Timer className="w-4 h-4 text-emerald-500 animate-pulse" />
                    <div className="flex flex-col">
                        <span className="text-[8px] font-black text-emerald-500/50 tracking-widest uppercase">OFFER EXPIRES IN</span>
                        <span className="text-lg font-black text-white tabular-nums leading-none tracking-tight">{timeLeft}</span>
                    </div>
                </div>
            )}

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-4 custom-scrollbar">
                {selectedSeats.map(s => (
                    <div key={s.id} className="flex justify-between items-center group/item p-3 rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-black tracking-widest text-emerald-500 uppercase">{s.level}</span>
                            <span className="text-sm font-bold text-gray-400">Row {s.row}, Col {s.col}</span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                            <span className="text-sm font-black text-white">${s.price}</span>
                            <span className="text-[8px] font-bold text-gray-600 uppercase tracking-tighter">{s.type}</span>
                        </div>
                    </div>
                ))}
            </div>

            {lockError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold animate-in fade-in slide-in-from-top-2">
                    {lockError}
                </div>
            )}

            <div className="flex justify-between items-end pt-6 border-t border-neutral-800">
                <span className="text-[10px] font-black tracking-[0.3em] text-gray-500 uppercase">SUBTOTAL</span>
                <div className="flex items-baseline gap-1">
                    <span className="text-sm font-bold text-emerald-500">$</span>
                    <span className="text-5xl font-black text-white tracking-tighter leading-none">{calculateTotal()}</span>
                </div>
            </div>

            <Button
                className="w-full h-16 rounded-2xl bg-white hover:bg-emerald-500 text-black hover:text-black font-black text-sm uppercase tracking-[0.2em] transition-all duration-300 disabled:bg-neutral-800 disabled:text-gray-600 shadow-[0_0_30px_rgba(16,185,129,0.3)]"
                disabled={selectedSeats.length !== requiredTickets || isLocking}
                onClick={handleLockAndSecure}
            >
                {isLocking ? (
                    <Loader2 className="h-5 w-5 animate-spin mx-auto text-black" />
                ) : (
                    lockToken ? "PROCEED TO CHECKOUT" : (selectedSeats.length === requiredTickets ? "SECURE TICKETS" : `SELECT ${requiredTickets - selectedSeats.length} MORE`)
                )}
            </Button>
        </div>
    );

    return (
        <div className="flex flex-col items-center gap-12 p-8 min-h-screen bg-black text-white selection:bg-emerald-500/30 pb-32">

            <TicketQuantityDialog
                isOpen={isQuantityDialogOpen}
                initialQuantity={requiredTickets}
                onSelectQuantity={(qty) => {
                    setRequiredTickets(qty);
                    setIsQuantityDialogOpen(false);
                    // If they reduce quantity below current selection, trim excess seats
                    if (selectedSeats.length > qty) {
                        setSelectedSeats(prev => prev.slice(0, qty));
                    }
                }}
            />

            <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
                <DialogContent
                    onOpenChange={setShowCheckout}
                    hideCloseButton={true}
                    className="sm:max-w-[700px] w-[95vw] max-h-[90vh] overflow-y-auto bg-neutral-950 border-neutral-800 p-8 shadow-2xl"
                >
                    <DialogHeader className="mb-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <DialogTitle className="text-3xl font-black tracking-tight text-white italic text-left">PAYMENT SECURED</DialogTitle>
                                <DialogDescription className="text-gray-500 font-medium uppercase tracking-widest text-[10px] text-left">
                                    Finalizing {selectedSeats.length} ticket(s) • Total ${calculateTotal()}
                                </DialogDescription>
                            </div>
                            {timeLeft !== null && (
                                <div className="flex flex-col items-end gap-1 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
                                    <span className="text-[8px] font-black text-gray-500 tracking-widest uppercase">EXPIRES</span>
                                    <span className="text-xl font-black text-emerald-500 tabular-nums">{timeLeft}</span>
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
                        }}
                        onSuccess={() => {
                            setShowCheckout(false);
                            setSelectedSeats([]);
                            localStorage.removeItem(`lockToken_${eventId}`);
                            localStorage.removeItem(`lockExpiry_${eventId}`);
                            setLockToken(null);
                            setLockExpiry(null);
                        }}
                    />
                </DialogContent>
            </Dialog>

            <Drawer open={showDrawer} onOpenChange={setShowDrawer}>
                <div className="p-8 pb-4">
                    <h2 className="text-2xl font-black italic tracking-tighter bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent uppercase text-center">
                        YOUR SELECTION
                    </h2>
                </div>
                <SummaryContent />
            </Drawer>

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
            )}

            {/* Stage Screen */}
            <div className="w-full max-w-6xl px-4 flex flex-col items-center gap-16 transition-all duration-700 animate-in fade-in zoom-in-95">
                <div className="w-full max-w-3xl relative px-4">
                    <div className="absolute inset-0 bg-emerald-500/10 blur-[100px] rounded-full"></div>
                    <div className="w-full h-2 bg-gradient-to-r from-transparent via-emerald-500 to-transparent rounded-full shadow-[0_0_30px_rgba(16,185,129,0.5)]"></div>
                    <div className="mt-4 text-center font-black tracking-[0.4em] sm:tracking-[0.8em] text-emerald-500/60 text-[8px] sm:text-[10px] uppercase italic">
                        SCREEN THIS WAY
                    </div>
                </div>

                {/* Seating Grid Container with Horizontal Scroll */}
                <div className="w-full overflow-x-auto pb-8 px-4 custom-scrollbar select-none">
                    <div
                        className="grid gap-1 sm:gap-2 mx-auto w-fit p-6 sm:p-10 bg-neutral-900/20 border border-neutral-800/30 rounded-[2rem] sm:rounded-[3rem] backdrop-blur-sm shadow-inner"
                        style={{ gridTemplateColumns: `auto repeat(${maxCol}, 1fr)` }}
                    >
                        {/* Top Left Empty Corner */}
                        <div className="w-6 h-6 sm:w-8 sm:h-8" />

                        {/* Column Headers (1, 2, 3...) */}
                        {Array.from({ length: maxCol }).map((_, i) => (
                            <div key={`col-header-${i + 1}`} className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center text-[10px] sm:text-xs font-black text-gray-500">
                                {i + 1}
                            </div>
                        ))}

                        {/* Grid Body with Row Headers */}
                        {Array.from({ length: (maxRow || 0) }).map((_, rIdx) => {
                            const r = rIdx + 1;
                            const rowLabel = String.fromCharCode(64 + r); // 1->A, 2->B...

                            return (
                                <React.Fragment key={`row-${r}`}>
                                    {/* Row Header (A, B, C...) */}
                                    <div className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center text-[10px] sm:text-xs font-black text-gray-500 mr-2 sm:mr-4">
                                        {rowLabel}
                                    </div>

                                    {/* Row Seats */}
                                    {Array.from({ length: maxCol }).map((_, cIdx) => {
                                        const c = cIdx + 1;
                                        const seat = filteredSeats.find(s => s.row === r && s.col === c);
                                        const isSelected = seat ? selectedSeats.find((s) => s.id === seat.id) : false;

                                        if (!seat) return <div key={`empty-${r}-${c}`} className="w-6 h-6 sm:w-8 sm:h-8 opacity-0" />;

                                        return (
                                            <button
                                                key={seat.id}
                                                className={cn(
                                                    "w-6 h-6 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center transition-all duration-300 transform",
                                                    "hover:scale-125 hover:z-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/50",
                                                    getSeatColor(seat, isSelected)
                                                )}
                                                style={getSeatButtonStyle(seat, isSelected)}
                                                onClick={() => toggleSeat(seat)}
                                                onMouseEnter={() => handleMouseEnter(seat.id)}
                                                onMouseLeave={() => handleMouseLeave(seat.id)}
                                                disabled={seat.status === 'SOLD' || (seat.status === 'LOCKED' && seat.lockToken !== lockToken)}
                                            >
                                                {/* User Presence Avatar in Hover Mode */}
                                                {hoveredByOthers.has(seat.id) && !isSelected && (
                                                    <User className="w-3 h-3 text-yellow-900 animate-pulse" />
                                                )}
                                                {!hoveredByOthers.has(seat.id) && (
                                                    <Armchair className={cn(
                                                        "w-3 h-3 sm:w-[14px] sm:h-[14px] transition-all",
                                                        isSelected ? "text-white" : seat.status === 'SOLD' ? "text-gray-800" : "text-white/40"
                                                    )} />
                                                )}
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
                <h4 className="text-[10px] font-black tracking-[0.3em] text-gray-500 uppercase text-center">TICKET TYPES & PRICING</h4>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-8 bg-neutral-900/30 border border-neutral-800 rounded-3xl backdrop-blur-md">
                    {event?.sections?.map(section => (
                        <div key={section.name} className="flex items-center gap-3 group cursor-default">
                            <div
                                className="w-4 h-4 rounded-md shadow-lg group-hover:scale-110 transition-transform"
                                style={{ backgroundColor: section.color, boxShadow: `0 0 15px ${section.color}40` }}
                            ></div>
                            <span className="text-[10px] font-black uppercase tracking-tighter text-gray-400">
                                {section.name} <span className="ml-1 text-emerald-400 opacity-80">${section.price}</span>
                            </span>
                        </div>
                    ))}
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-md bg-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.5)]"></div>
                        <span className="text-[10px] font-black uppercase tracking-tighter text-sky-400">SELECTED</span>
                    </div>
                    {/* Hover indicator legend */}
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-md bg-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.5)]"></div>
                        <span className="text-[10px] font-black uppercase tracking-tighter text-yellow-400">VIEWING</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-md bg-neutral-800 border border-neutral-700"></div>
                        <span className="text-[10px] font-black uppercase tracking-tighter text-gray-600">OCCUPIED</span>
                    </div>
                </div>
            </div>

            {/* Floating Selection Bar Container */}
            {requiredTickets && (
                <div className="fixed bottom-8 inset-x-0 z-[100] pointer-events-none flex flex-col items-center gap-3 px-4">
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
                                    <span className="text-2xl font-black italic tracking-tighter">{selectedSeats.length} <span className="text-lg text-emerald-900">/ {requiredTickets}</span></span>
                                    <span className="text-[10px] font-black uppercase tracking-wider opacity-60">SEATS SELECTED</span>
                                </div>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-10 w-10 rounded-full border-black/20 bg-black/10 hover:bg-black/80 text-black hover:text-emerald-400 transition-all p-0 shadow-sm hover:shadow-md"
                                    onClick={() => setIsQuantityDialogOpen(true)}
                                    title="Edit Quantity"
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="h-6 w-[1px] bg-black/10"></div>
                            <div className="flex items-baseline">
                                <span className="text-[16px] font-black uppercase tracking-wider opacity-60">$</span>
                                <span className="text-2xl font-black tracking-tighter leading-none">{calculateTotal()}</span>
                            </div>
                        </div>
                        <Button
                            onClick={() => setShowDrawer(true)}
                            disabled={selectedSeats.length !== requiredTickets}
                            className="h-12 w-full sm:w-auto px-10 rounded-2xl sm:rounded-full bg-black text-white hover:bg-neutral-900 font-black text-xs uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Review Selection
                        </Button>
                    </div>
                </div>
            )}

            <StatusDialog
                open={showStrandedConfirm}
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
        </div>
    );
}
