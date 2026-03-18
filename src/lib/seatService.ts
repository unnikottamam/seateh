/**
 * seatService.ts
 * 
 * Handles all direct API calls to the Next.js backend for seating operations,
 * keeping the UI components clean and abstracting away the HTTP fetch layer.
 */

interface EventData {
    seats: any[];
    event: any;
}

export const seatService = {
    /**
     * Fetch initial seating map and event details
     */
    async fetchEventData(eventId: string): Promise<EventData> {
        const [seatsRes, eventRes] = await Promise.all([
            fetch(`/api/seats?eventId=${eventId}`),
            fetch(`/api/events/${eventId}`)
        ]);

        let seats = [];
        let event = null;

        if (seatsRes.ok) {
            const data = await seatsRes.json();
            seats = Array.isArray(data) ? data : [];
        }

        if (eventRes.ok) {
            event = await eventRes.json();
        }

        return { seats, event };
    },

    /**
     * Lock specific seats for a temporary period
     */
    async lockSeats(seatIds: string[], existingToken: string | null = null) {
        const res = await fetch('/api/seats/lock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                seatIds,
                lockToken: existingToken
            })
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to lock seats');
        }

        return await res.json();
    },

    /**
     * Unlock previously hold seats and clean up local storage
     */
    async unlockSeats(eventId: string, lockToken: string | null) {
        if (!lockToken) return;

        try {
            await fetch('/api/seats/unlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lockToken })
            });
        } catch (error) {
            // Silently handle backend unlock errors on the frontend
        }

        // Always clean up local storage regardless of backend result
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(`lockToken_${eventId}`);
            localStorage.removeItem(`lockExpiry_${eventId}`);
        }
    },

    /**
     * Finalize checkout process for selected seats
     */
    async processCheckout(data: any) {
        const res = await fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });

        if (!res.ok) {
            throw new Error("Checkout failed server-side");
        }

        return await res.json();
    }
};
