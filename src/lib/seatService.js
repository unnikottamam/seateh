/**
 * seatService.js
 * 
 * Handles all direct API calls to the Next.js backend for seating operations,
 * keeping the UI components clean and abstracting away the HTTP fetch layer.
 */

export const seatService = {
    /**
     * Fetch initial seating map and event details
     * @param {string} eventId 
     * @returns {Promise<{seats: Array, event: Object}>}
     */
    async fetchEventData(eventId) {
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
     * @param {Array<string>} seatIds 
     * @param {string|null} existingToken 
     * @returns {Promise<{lockToken: string, expiresAt: number, updatedSeats: Array}>}
     */
    async lockSeats(seatIds, existingToken = null) {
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
     * @param {string} eventId 
     * @param {string} lockToken 
     */
    async unlockSeats(eventId, lockToken) {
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
     * @param {Object} data - {name, email, seats, lockToken}
     * @returns {Promise<Object>}
     */
    async processCheckout(data) {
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
