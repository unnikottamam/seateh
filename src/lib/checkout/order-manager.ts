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

/**
 * Minimal shape of a DB Order row as returned by Prisma.
 * We cannot import PrismaClient types directly when the client hasn't been
 * regenerated yet, so we define the fields we actually depend on here.
 */
export interface OrderRecord {
    id: string
    firstName: string
    lastName: string
    email: string | null
    status: string
    eventId: string | null
    seatIds: string[]
    ticketSelections: OrderTicketSelection[] | null
    subtotal: number
    platformFee: number
    taxAmount: number
    total: number
    isFree: boolean
    itemCount: number | null
    userId: string | null
    createdAt: Date
    updatedAt: Date
}

export interface CreateSeatOrderInput {
    firstName: string
    lastName: string
    email: string
    phone?: string
    eventId: string
    seatIds: string[]
    lockToken: string
    subtotal: number
    platformFee: number
    taxAmount: number
    totalAmount: number
    ticketSelections?: OrderTicketSelection[]
    userId?: string | null
}

export interface CreateTicketOrderInput {
    firstName: string
    lastName: string
    email: string
    phone?: string
    eventId: string
    subtotal: number
    platformFee: number
    taxAmount: number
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
export async function getOrCreateSeatOrder(
    input: CreateSeatOrderInput
): Promise<{ order: OrderRecord; isExisting: boolean }> {
    const { firstName, lastName, email, phone = '8888888888', eventId, seatIds, lockToken, subtotal, platformFee, taxAmount, totalAmount, ticketSelections, userId } = input

    // ── 1. Check for an existing PENDING order within the payment window ───────
    const cutoff = new Date(Date.now() - PENDING_ORDER_TTL_MS)

    // Using $queryRaw to bypass Prisma type check while client isn't regenerated.
    // This is equivalent to a findFirst with seatIds array equality.
    const existing = await prisma.$queryRaw<OrderRecord[]>`
        SELECT * FROM orders
        WHERE email = ${email}
          AND event_id = ${eventId}
          AND status = 'PENDING'
          AND created_at >= ${cutoff}
          AND seat_ids = ${seatIds}::text[]
        LIMIT 1
    `

    if (existing.length > 0) {
        // Extend the seat locks so the user keeps their 10-min window from NOW
        await extendSeatLocks(seatIds, lockToken)
        return { order: existing[0], isExisting: true }
    }

    // ── 2. Create a new PENDING order using plain SQL to avoid stale Prisma types ─
    const [order] = await prisma.$queryRaw<OrderRecord[]>`
        INSERT INTO orders (
            id, first_name, last_name, email, phone, user_id, event_id,
            subtotal, platform_fee, tax_amount, total,
            status, is_free, item_count, seat_ids, ticket_selections,
            created_by, updated_by, created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            ${firstName}, ${lastName}, ${email}, ${phone},
            ${userId ?? null}, ${eventId},
            ${subtotal}, ${platformFee}, ${taxAmount}, ${totalAmount},
            'PENDING', false, ${seatIds.length},
            ${seatIds}::text[],
            ${ticketSelections ? JSON.stringify(ticketSelections) : null}::jsonb,
            ${userId ?? null}, ${userId ?? null},
            NOW(), NOW()
        )
        RETURNING *
    `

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
): Promise<{ order: OrderRecord; isExisting: boolean }> {
    const { firstName, lastName, email, phone = '8888888888', eventId, subtotal, platformFee, taxAmount, totalAmount, totalQty, ticketSelections, userId } = input

    // ── 1. Check for an existing PENDING order ────────────────────────────────
    const cutoff = new Date(Date.now() - PENDING_ORDER_TTL_MS)

    const existingCandidates = await prisma.$queryRaw<OrderRecord[]>`
        SELECT * FROM orders
        WHERE email = ${email}
          AND event_id = ${eventId}
          AND status = 'PENDING'
          AND created_at >= ${cutoff}
    `

    if (existingCandidates.length > 0) {
        const requestedKey = buildSelectionsKey(ticketSelections)
        const match = existingCandidates.find(o => {
            const existing: OrderTicketSelection[] = (o.ticketSelections as OrderTicketSelection[] | null) ?? []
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

    // ── 3. Create inside a Postgres advisory lock ─────────────────────────────
    const order = await prisma.$transaction(async (tx) => {
        // Acquire exclusive advisory lock for this event's checkout
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`checkout:${eventId}`}))`

        // Re-count inside the lock — authoritative capacity check
        const activeOrders = await tx.$queryRaw<{ ticket_selections: string | null }[]>`
            SELECT ticket_selections FROM orders
            WHERE event_id = ${eventId}
              AND (
                status IN ('CONFIRMED', 'PAID', 'MANUAL_RESERVED')
                OR (status = 'PENDING' AND created_at >= ${cutoff})
              )
        `

        const soldCounts: Record<string, number> = {}
        activeOrders.forEach(o => {
            const sels: OrderTicketSelection[] = o.ticket_selections
                ? (typeof o.ticket_selections === 'string'
                    ? JSON.parse(o.ticket_selections)
                    : o.ticket_selections as unknown as OrderTicketSelection[])
                : []
            sels.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity
            })
        })

        for (const [typeName, totalRequested] of Object.entries(requestedByType)) {
            const typeConfig = ticketTypesConfig.find(t => t.name === typeName)
            if (!typeConfig) throw new Error(`Unknown ticket type: ${typeName}`)
            const available = typeConfig.maxTickets - (soldCounts[typeName] || 0)
            if (totalRequested > available) {
                const err = Object.assign(new Error('CAPACITY_EXCEEDED'), { typeName, available })
                throw err
            }
        }

        const [newOrder] = await tx.$queryRaw<OrderRecord[]>`
            INSERT INTO orders (
                id, first_name, last_name, email, phone, user_id, event_id,
                subtotal, platform_fee, tax_amount, total,
                status, is_free, item_count, seat_ids, ticket_selections,
                created_by, updated_by, created_at, updated_at
            ) VALUES (
                gen_random_uuid(),
                ${firstName}, ${lastName}, ${email}, ${phone},
                ${userId ?? null}, ${eventId},
                ${subtotal}, ${platformFee}, ${taxAmount}, ${totalAmount},
                'PENDING', false, ${totalQty},
                ARRAY[]::text[],
                ${JSON.stringify(ticketSelections)}::jsonb,
                ${userId ?? null}, ${userId ?? null},
                NOW(), NOW()
            )
            RETURNING *
        `
        return newOrder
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
 * - Marks order.status = EXPIRED or CANCELLED
 * - Removes Redis lock keys
 */
export async function releaseOrderInventory(
    orderId: string,
    reason: 'EXPIRED' | 'CANCELLED' = 'EXPIRED'
): Promise<void> {
    const results = await prisma.$queryRaw<Pick<OrderRecord, 'status' | 'seatIds'>[]>`
        SELECT status, seat_ids as "seatIds" FROM orders WHERE id = ${orderId}
    `
    const order = results[0]
    if (!order) return
    if (order.status === 'PAID' || order.status === 'CONFIRMED') return // Never release a paid order

    const seatIds: string[] = order.seatIds ?? []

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
    await prisma.$executeRaw`UPDATE orders SET status = ${reason} WHERE id = ${orderId}`
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Build a stable canonical key for a ticket selection array, for deduplication matching */
function buildSelectionsKey(selections: OrderTicketSelection[]): string {
    return selections
        .map(s => `${s.name}:${s.categoryLabel ?? ''}:${s.quantity}`)
        .sort()
        .join('|')
}
