import { useState, useEffect, useRef } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase'

/**
 * Subscribes to real-time order changes for a ticket-only event and keeps
 * soldCounts up to date for all connected clients simultaneously.
 *
 * Requires the `orders` table to have Realtime enabled in the Supabase dashboard:
 *   Table Editor → orders → Enable Realtime (or via Supabase SQL: alter publication supabase_realtime add table orders)
 */
export function useRealtimeSoldCounts(
    eventId: string,
    initialCounts: Record<string, number>
) {
    const [soldCounts, setSoldCounts] = useState<Record<string, number>>(initialCounts)
    const fetchingRef = useRef(false)
    const supabase = createSupabaseBrowserClient()

    const fetchCounts = () => {
        if (fetchingRef.current) return
        fetchingRef.current = true
        fetch(`/api/events/${eventId}/sold-counts`)
            .then(r => r.ok ? r.json() : null)
            .then(data => { if (data) setSoldCounts(data) })
            .catch(() => {})
            .finally(() => { fetchingRef.current = false })
    }

    useEffect(() => {
        if (!eventId) return

        // Fetch fresh counts on mount (server prop may be stale)
        fetchCounts()

        // Subscribe to any INSERT or UPDATE on the orders table for this event.
        // When an order is created (checkout started), paid (webhook), or cancelled
        // (abandon cancel), all connected clients immediately re-fetch the aggregate.
        const channel = supabase
            .channel(`sold-counts-${eventId}`, {
                config: { broadcast: { self: false } },
            })
            .on(
                'postgres_changes' as any,
                {
                    event: '*',
                    schema: 'public',
                    table: 'orders',
                    filter: `event_id=eq.${eventId}`,
                },
                () => fetchCounts()
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventId])

    return { soldCounts, setSoldCounts }
}
