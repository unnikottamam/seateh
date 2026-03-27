import { useState, useEffect, useRef } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase';
import { seatService } from '@/lib/seatService';

export interface Seat {
    id: string;
    eventId: string;
    row: number;
    col: number;
    rowLabel?: string | null;
    colLabel?: string | null;
    level?: string;
    type: string;
    price: number;
    status: 'AVAILABLE' | 'LOCKED' | 'SOLD';
    lockToken?: string | null;
    orderId?: string | null;
}

export function useRealtimeSeats(eventId: string) {
    const [seatMap, setSeatMap] = useState<Record<string, Seat>>({});
    const [event, setEvent] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const [lockToken, setLockToken] = useState<string | null>(null);
    const [lockExpiry, setLockExpiry] = useState<number | null>(null);
    const [timeLeft, setTimeLeft] = useState<string | null>(null);
    const [isExpiring, setIsExpiring] = useState(false);

    const supabase = createSupabaseBrowserClient();
    const channelRef = useRef<any>(null);

    // 1. Setup Realtime Subscription & Initial Fetch
    useEffect(() => {
        if (!eventId) return;

        // Subscribe to Postgres changes for Seats table
        const channel = supabase.channel(`event-${eventId}`, {
            config: {
                broadcast: { self: false },
            },
        });

        channel
            .on(
                'postgres_changes' as any,
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'seats',
                    filter: `event_id=eq.${eventId}`,
                },
                (payload: any) => {
                    const seat = payload.new;
                    // Normalize snake_case from DB to camelCase for app
                    const normalized: Seat = {
                        id: seat.id,
                        eventId: seat.event_id,
                        row: seat.row,
                        col: seat.col,
                        rowLabel: seat.row_label,
                        colLabel: seat.col_label,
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
            .subscribe();

        channelRef.current = channel;

        // Fetch initial data
        async function loadInitialData() {
            try {
                const { seats, event: fetchedEvent } = await seatService.fetchEventData(eventId);

                if (fetchedEvent) setEvent(fetchedEvent);

                if (seats.length > 0) {
                    const newSeatMap = seats.reduce((acc: Record<string, Seat>, seat: Seat) => {
                        acc[seat.id] = seat;
                        return acc;
                    }, {});

                    // Restore lock token from localStorage
                    let activeToken = lockToken;
                    if (!activeToken) {
                        const saved = localStorage.getItem(`lockToken_${eventId}`);
                        const savedExpiry = localStorage.getItem(`lockExpiry_${eventId}`);
                        if (saved) {
                            activeToken = saved;
                            setLockToken(saved);
                            if (savedExpiry) setLockExpiry(parseInt(savedExpiry));
                        }
                    }

                    setSeatMap(newSeatMap); // we still let the component filter selected vs active token
                }
            } catch (error) {
                // Silently handle error in production
            } finally {
                setLoading(false);
            }
        }

        loadInitialData();

        return () => {
            supabase.removeChannel(channel);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventId]);

    // 2. Countdown Timer Logic
    useEffect(() => {
        if (!lockExpiry) {
            setTimeLeft(null);
            return;
        }

        const tick = () => {
            const now = Date.now();
            const diff = lockExpiry - now;
            if (diff <= 0) {
                setTimeLeft('0:00');
                setIsExpiring(false);

                // Explicitly inform backend to release locks instantly in UI
                if (lockToken) {
                    seatService.unlockSeats(eventId, lockToken).catch(() => { });

                    // Optimistically release them on the UI immediately so they look available
                    setSeatMap(prev => {
                        const next = { ...prev };
                        Object.values(next).forEach(seat => {
                            if (seat.lockToken === lockToken) {
                                next[seat.id] = { ...seat, status: 'AVAILABLE' as const, lockToken: null };
                            }
                        });
                        return next;
                    });
                }

                // Clear everything when expired
                setLockToken(null);
                setLockExpiry(null);

                if (typeof window !== 'undefined') {
                    localStorage.removeItem(`lockToken_${eventId}`);
                    localStorage.removeItem(`lockExpiry_${eventId}`);
                }
            } else {
                setIsExpiring(diff <= 15000);
                const mins = Math.floor(diff / 60000);
                const secs = Math.floor((diff % 60000) / 1000);
                setTimeLeft(`${mins}:${secs < 10 ? '0' : ''}${secs}`);
            }
        };

        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [lockExpiry, eventId, lockToken]);

    // Cleanup helper
    const clearLockState = () => {
        setLockToken(null);
        setLockExpiry(null);
        if (typeof window !== 'undefined') {
            localStorage.removeItem(`lockToken_${eventId}`);
            localStorage.removeItem(`lockExpiry_${eventId}`);
        }
    };

    // Re-fetch fresh seat data from the server (used after expiry to clear stale lock states)
    const refreshSeats = async () => {
        try {
            const { seats } = await seatService.fetchEventData(eventId);
            if (seats.length > 0) {
                const newSeatMap = seats.reduce((acc: Record<string, Seat>, seat: Seat) => {
                    acc[seat.id] = seat;
                    return acc;
                }, {});
                setSeatMap(newSeatMap);
            }
        } catch {
            // silently ignore — UI stays with whatever optimistic state it has
        }
    };

    return {
        seatMap,
        setSeatMap,
        event,
        loading,
        lockToken,
        setLockToken,
        lockExpiry,
        setLockExpiry,
        timeLeft,
        setTimeLeft,
        isExpiring,
        clearLockState,
        refreshSeats,
    };
}
