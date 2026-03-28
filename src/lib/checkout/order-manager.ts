/**
 * order-manager.ts
 *
 * Centralized service for all order lifecycle operations.
 * Handles:
 *  - Idempotent order creation (Get-or-Create pattern)
 *  - Seat lock extension when entering payment step
 *  - Inventory release when orders expire or are cancelled
 *
 * All seat-based operations use Redis for distributed locking and
 * Postgres advisory locks (pg_advisory_xact_lock) for GA ticket capacity.
 */

import prisma from '@/lib/prisma'
import { redis, lockKey, PAYMENT_TTL_SECONDS, PENDING_ORDER_TTL_MS } from '@/lib/redis'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrderTicketSelection {
    name: string
    categoryLabel?: string
    subType?: string
    price: number
    quantity: number
    requiresSeat?: boolean
}

export interface CreateSeatOrderInput {
    firstName: string
    lastName: string
    email: string
    eventId: string
    seatIds: string[]
    lockToken: string
    totalAmount: number
    ticketSelections?: OrderTicketSelection[]
    userId?: string | null
}

export interface CreateTicketOrderInput {
    firstName: string
    lastName: string
    email: string
    eventId: string
    totalAmount: number
    totalQty: number
    ticketSelections: OrderTicketSelection[]
    userId?: string | null
}

// ─── Seat-based: Idempotent Order Get-or-Create ───────────────────────────────

/**
 * For seat-based events:
 * 1. Checks if there is already a PENDING order for this email + same seatIds within the payment window.
 * 2. If yes, returns the existing order (idempotent — no duplicate created).
 * 3. If no, creates a fresh PENDING order.
 *
 * After creating/finding the order, extends the Redis seat locks to PAYMENT_TTL_SECONDS (10 min).
 */
export async function getOrCreateSeatOrder(input: CreateSeatOrderInput) {
    const { firstName, lastName, email, eventId, seatIds, lockToken, totalAmount, ticketSelections, userId } = input

    // ── 1. Check for an existing PENDING order within the payment window ───────
    const cutoff = new Date(Date.now() - PENDING_ORDER_TTL_MS)
    const existing = await (prisma.order as any).findFirst({
        where: {
            email,
            eventId,
            status: 'PENDING',
            createdAt: { gte: cutoff },
            seatIds: { equals: seatIds },
        },
    }) as any

    if (existing) {
        // Extend the seat locks so the user keeps their 10-min window from NOW
        await extendSeatLocks(seatIds, lockToken)
        return { order: existing, isExisting: true }
    }

    // ── 2. Create a new PENDING order ─────────────────────────────────────────
    const order = await (prisma.order as any).create({
        data: {
            firstName,
            lastName,
            name: `${firstName} ${lastName}`.trim(),
            email,
            userId: userId ?? null,
            eventId,
            total: totalAmount,
            status: 'PENDING',
            isFree: false,
            itemCount: seatIds.length,
            seatIds,
            createdBy: userId ?? null,
            updatedBy: userId ?? null,
            ...(ticketSelections?.length ? { ticketSelections: ticketSelections as any } : {}),
        },
    })

    // Extend seat locks to the payment window
    await extendSeatLocks(seatIds, lockToken)

    return { order, isExisting: false }
}

// ─── GA/Ticket-only: Idempotent Order Get-or-Create ──────────────────────────

/**
 * For GA ticket-only events:
 * 1. Checks if there is already a PENDING order for this email + same event + same selections within the window.
 * 2. If yes, returns the existing order.
 * 3. If no, creates a new one inside a Postgres advisory lock to prevent overselling.
 */
export async function getOrCreateTicketOrder(
    input: CreateTicketOrderInput,
    ticketTypesConfig: { name: string; maxTickets: number }[]
) {
    const { firstName, lastName, email, eventId, totalAmount, totalQty, ticketSelections, userId } = input

    // ── 1. Check for an existing PENDING order ────────────────────────────────
    const cutoff = new Date(Date.now() - PENDING_ORDER_TTL_MS)

    // We match on email + eventId + same ticket type names/quantities
    const existingCandidates = await (prisma.order as any).findMany({
        where: {
            email,
            eventId,
            status: 'PENDING',
            createdAt: { gte: cutoff },
        },
    }) as any[]

    if (existingCandidates.length > 0) {
        // Find one with matching selections (same types + quantities)
        const requestedKey = buildSelectionsKey(ticketSelections)
        const match = existingCandidates.find(o => {
            const existing = (o.ticketSelections as OrderTicketSelection[] | null) ?? []
            return buildSelectionsKey(existing) === requestedKey
        })
        if (match) {
            return { order: match, isExisting: true }
        }
    }

    // ── 2. Build a map of what's been requested ───────────────────────────────
    const requestedByType: Record<string, number> = {}
    for (const sel of ticketSelections) {
        requestedByType[sel.name] = (requestedByType[sel.name] || 0) + sel.quantity
    }

    // ── 3. Create inside a Postgres advisory lock (serialises concurrent checkouts for this event) ──
    let order: any
    order = await prisma.$transaction(async (tx) => {
        // Acquire exclusive advisory lock for this event's checkout
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`checkout:${eventId}`}))`

        // Re-count inside the lock — authoritative capacity check
        const activeOrders = await (tx as any).order.findMany({
            where: {
                eventId,
                OR: [
                    { status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
                    { status: 'PENDING', createdAt: { gte: cutoff } },
                ],
            },
            select: { ticketSelections: true },
        })

        const soldCounts: Record<string, number> = {}
        activeOrders.forEach((o: any) => {
            const sels = o.ticketSelections as OrderTicketSelection[] | null
            sels?.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity
            })
        })

        for (const [typeName, totalRequested] of Object.entries(requestedByType)) {
            const typeConfig = ticketTypesConfig.find(t => t.name === typeName)!
            const available = typeConfig.maxTickets - (soldCounts[typeName] || 0)
            if (totalRequested > available) {
                const err = new Error('CAPACITY_EXCEEDED') as any
                err.typeName = typeName
                err.available = available
                throw err
            }
        }

        return await (tx as any).order.create({
            data: {
                firstName,
                lastName,
                name: `${firstName} ${lastName}`.trim(),
                email,
                userId: userId ?? null,
                eventId,
                total: totalAmount,
                status: 'PENDING',
                isFree: false,
                itemCount: totalQty,
                seatIds: [],
                ticketSelections: ticketSelections as any,
                createdBy: userId ?? null,
                updatedBy: userId ?? null,
            },
        })
    })

    return { order, isExisting: false }
}

// ─── Seat Lock Extension ──────────────────────────────────────────────────────

/**
 * Extends (or resets) the Redis TTL for all seat locks to PAYMENT_TTL_SECONDS.
 * Called when a user enters the payment step to give them a full 10-minute window.
 */
export async function extendSeatLocks(seatIds: string[], lockToken: string): Promise<void> {
    if (!redis || seatIds.length === 0) return
    const pipeline = redis.pipeline()
    seatIds.forEach(id => {
        pipeline.set(lockKey(id), lockToken, { ex: PAYMENT_TTL_SECONDS })
    })
    await pipeline.exec()
}

// ─── Inventory Release ────────────────────────────────────────────────────────

/**
 * Releases inventory for an expired or cancelled order.
 * - Sets seat.status = AVAILABLE, clears lockToken (seat-based events)
 * - Marks order.status = EXPIRED
 * - Removes Redis lock keys
 */
export async function releaseOrderInventory(orderId: string, reason: 'EXPIRED' | 'CANCELLED' = 'EXPIRED'): Promise<void> {
    const order = await (prisma.order as any).findUnique({
        where: { id: orderId },
        select: { status: true, seatIds: true },
    })

    if (!order) return
    if (order.status === 'PAID' || order.status === 'CONFIRMED') return // Never release a paid order

    const seatIds = (order.seatIds as string[]) ?? []

    // Release seats back to AVAILABLE
    if (seatIds.length > 0) {
        if (redis) {
            const pipeline = redis.pipeline()
            seatIds.forEach(id => pipeline.del(lockKey(id)))
            await pipeline.exec()
        }
        await prisma.seat.updateMany({
            where: { id: { in: seatIds } },
            data: { status: 'AVAILABLE', lockToken: null, updatedBy: null },
        })
    }

    // Update order status
    await (prisma.order as any).update({
        where: { id: orderId },
        data: { status: reason },
    })
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Build a stable canonical key for a ticket selection array, for deduplication matching */
function buildSelectionsKey(selections: OrderTicketSelection[]): string {
    return selections
        .map(s => `${s.name}:${s.categoryLabel ?? ''}:${s.quantity}`)
        .sort()
        .join('|')
}
