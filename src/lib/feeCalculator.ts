/**
 * feeCalculator.ts
 *
 * Centralised platform fee + tax calculation for all checkout flows.
 *
 * feePaidBy:
 *   "ATTENDEE"  → platform fee is added on top of ticket price (attendee pays)
 *   "ORGANIZER" → platform fee is absorbed by organizer (attendee sees ticket price only)
 *
 * taxPaidBy:
 *   "ATTENDEE"  → tax is added on top (attendee pays)
 *   "ORGANIZER" → tax is absorbed by organizer (no tax line item for attendee)
 */

/** Platform fee per ticket (CAD) */
export const PLATFORM_FEE_SEAT = 0.85;    // SEAT_SELECTION events
export const PLATFORM_FEE_TICKET = 0.75;  // TICKET_ONLY events

export interface OrderBreakdown {
    /** Sum of base ticket prices (before any fees/taxes) */
    subtotal: number;
    /** Platform fee charged to attendee; 0 if organizer absorbs */
    platformFee: number;
    /** Tax charged to attendee; 0 if organizer absorbs */
    taxAmount: number;
    /** Grand total = subtotal + platformFee + taxAmount */
    total: number;
}

export interface CalculateBreakdownInput {
    subtotal: number;
    ticketCount: number;
    eventType: string;    // 'SEAT_SELECTION' | 'TICKET_ONLY'
    feePaidBy: string;    // 'ATTENDEE' | 'ORGANIZER'
    taxPaidBy: string;    // 'ATTENDEE' | 'ORGANIZER'
    taxRatePercent: number; // e.g. 13 for 13%, 0 for no tax
    isFree?: boolean;
}

/**
 * Calculate the full order cost breakdown.
 * All amounts are rounded to 2 decimal places.
 */
export function calculateBreakdown(input: CalculateBreakdownInput): OrderBreakdown {
    const { subtotal, ticketCount, eventType, feePaidBy, taxPaidBy, taxRatePercent, isFree } = input;

    if (isFree || subtotal === 0) {
        return { subtotal: 0, platformFee: 0, taxAmount: 0, total: 0 };
    }

    const feePerTicket = eventType === 'SEAT_SELECTION' ? PLATFORM_FEE_SEAT : PLATFORM_FEE_TICKET;
    const platformFee = feePaidBy === 'ATTENDEE'
        ? round2(feePerTicket * ticketCount)
        : 0;

    // Tax is calculated on (subtotal + platformFee) when attendee pays both
    const taxBase = subtotal + (feePaidBy === 'ATTENDEE' ? platformFee : 0);
    const taxAmount = taxPaidBy === 'ATTENDEE' && taxRatePercent > 0
        ? round2(taxBase * (taxRatePercent / 100))
        : 0;

    const total = round2(subtotal + platformFee + taxAmount);

    return { subtotal, platformFee, taxAmount, total };
}

function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

/** Human-readable label for a tax province/rate */
export function formatTaxLabel(provinceCode: string, provinceName: string, totalRate: number): string {
    return `${provinceName} Tax (${totalRate}%)`;
}
