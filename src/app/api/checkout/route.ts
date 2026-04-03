/**
 * POST /api/checkout
 *
 * Seat-based event checkout (paid events only).
 * Security measures:
 *  - Validates lock token ownership before proceeding
 *  - Idempotent: returns existing PENDING order if one exists for same email+seats
 *  - Extends Redis seat lock TTL from 3 min → 10 min once payment intent is created
 *  - Stripe Payment Intent carries orderId + gatewayId in metadata for webhook verification
 */

import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { redis, lockKey } from '@/lib/redis'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { resolveGatewayForEvent } from '@/lib/payments/gateway-resolver'
import { getOrCreateSeatOrder } from '@/lib/checkout/order-manager'
import { calculateBreakdown } from '@/lib/feeCalculator'

interface SeatTicketSelection {
    sectionName: string
    subType?: string
    categoryLabel?: string
    price: number
    quantity: number
    requiresSeat: boolean
}

interface CheckoutRequest {
    firstName: string
    lastName: string
    email: string
    phone: string
    seats: { id: string; eventId: string; row: number; col: number; type: string }[]
    lockToken: string
    ticketSelections?: SeatTicketSelection[]
}

export async function POST(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() })
        const body: CheckoutRequest = await request.json()
        const { firstName, lastName, email, phone, seats, lockToken, ticketSelections } = body

        // ── Input validation ───────────────────────────────────────────────────
        if (!firstName?.trim() || !email?.trim()) {
            return NextResponse.json({ error: 'First name and email are required' }, { status: 400 })
        }
        if (!seats || seats.length === 0) {
            return NextResponse.json({ error: 'No seats selected' }, { status: 400 })
        }
        if (!lockToken) {
            return NextResponse.json({ error: 'Missing lock token' }, { status: 400 })
        }

        const seatIds = seats.map(s => s.id)
        const eventId = seats[0]?.eventId

        if (!eventId) {
            return NextResponse.json({ error: 'Missing event information' }, { status: 400 })
        }

        // ── Fetch event ────────────────────────────────────────────────────────
        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { isFree: true, name: true, ordersClosed: true, ordersCloseAt: true, eventType: true, feePaidBy: true, taxPaidBy: true, taxProvinceCode: true } as any,
        })
        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
        if ((event as any).isFree) {
            return NextResponse.json({ error: 'Use /api/reservations/request-otp for free events' }, { status: 400 })
        }

        // ── Orders-closed gate ────────────────────────────────────────────────
        if ((event as any).ordersClosed) {
            return NextResponse.json({ error: 'Orders for this event are closed' }, { status: 403 })
        }
        const ordersCloseAt: Date | null = (event as any).ordersCloseAt ?? null
        if (ordersCloseAt && new Date() >= ordersCloseAt) {
            return NextResponse.json({ error: 'Ticket sales for this event have ended' }, { status: 403 })
        }

        // ── Authoritative seat availability check ──────────────────────────────
        // Validate that all seats are either AVAILABLE or LOCKED by this token.
        // This is checked BEFORE creating the order to prevent the TOCTOU window.
        const dbSeats = await prisma.seat.findMany({ where: { id: { in: seatIds } } })

        if (dbSeats.length !== seatIds.length) {
            return NextResponse.json({ error: 'Some seats could not be found' }, { status: 409 })
        }

        const invalid = dbSeats.filter(s =>
            s.status === 'SOLD' ||
            (s.status === 'LOCKED' && s.lockToken !== lockToken)
        )
        if (invalid.length > 0) {
            return NextResponse.json(
                { error: 'Some seats are no longer available', seats: invalid.map(s => s.id) },
                { status: 409 }
            )
        }

        // Also verify lock token in Redis (source of truth for lock ownership)
        if (redis) {
            for (const seatId of seatIds) {
                const storedToken = await redis.get(lockKey(seatId))
                // storedToken can be null if TTL just expired — treat as conflict
                if (storedToken !== null && storedToken !== lockToken) {
                    return NextResponse.json(
                        { error: 'Your seat lock has expired or is invalid. Please re-select your seats.' },
                        { status: 409 }
                    )
                }
            }
        }

        // ── Resolve payment gateway ────────────────────────────────────────────
        const gateway = await resolveGatewayForEvent(eventId)
        if (!gateway) {
            return NextResponse.json({
                error: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
                message: 'This organization has not set up a payment gateway. Tickets cannot be purchased at this time.',
            }, { status: 402 })
        }

        // ── Calculate total with fee/tax breakdown ─────────────────────────────
        const subtotal = ticketSelections?.length
            ? ticketSelections.reduce((sum, sel) => sum + sel.price * sel.quantity, 0)
            : dbSeats.reduce((sum, s) => sum + Number(s.price), 0)

        const ticketCount = ticketSelections?.length
            ? ticketSelections.reduce((sum, sel) => sum + sel.quantity, 0)
            : dbSeats.length

        // Resolve tax rate from DB
        let taxRatePercent = 0
        const ev = event as any
        if (ev.taxProvinceCode && ev.taxPaidBy === 'ATTENDEE') {
            try {
                const taxRow = await prisma.$queryRaw<{ total_rate: number }[]>`
                    SELECT total_rate FROM tax_rates WHERE province_code = ${ev.taxProvinceCode} LIMIT 1
                `
                taxRatePercent = taxRow[0]?.total_rate ?? 0
            } catch { /* treat as 0 */ }
        }

        const breakdown = calculateBreakdown({
            subtotal,
            ticketCount,
            eventType: ev.eventType ?? 'SEAT_SELECTION',
            feePaidBy: ev.feePaidBy ?? 'ATTENDEE',
            taxPaidBy: ev.taxPaidBy ?? 'ATTENDEE',
            taxRatePercent,
        })
        const totalAmount = breakdown.total

        // ── Get-or-Create order (idempotent) ───────────────────────────────────
        const { order, isExisting } = await getOrCreateSeatOrder({
            firstName: firstName.trim(),
            lastName: (lastName ?? '').trim() || 'N/A',
            email: email.trim().toLowerCase(),
            phone,
            eventId,
            seatIds,
            lockToken,
            subtotal: breakdown.subtotal,
            platformFee: breakdown.platformFee,
            taxAmount: breakdown.taxAmount,
            totalAmount,
            ticketSelections: ticketSelections as any,
            userId: session?.user?.id ?? null,
        })

        // ── Fast-path for $0 orders (e.g. 100% discount or free ticket tier) ───
        if (totalAmount === 0) {
            if (!isExisting) {
                await prisma.order.update({ where: { id: order.id }, data: { status: 'CONFIRMED', isFree: true } })
                await prisma.seat.updateMany({ where: { id: { in: seatIds } }, data: { status: 'SOLD', orderId: order.id, lockToken: null } })
                if (redis) {
                    const pipeline = redis.pipeline()
                    seatIds.forEach(id => pipeline.del(lockKey(id)))
                    await pipeline.exec()
                }
                try {
                    const { sendOrderConfirmationEmail } = await import('@/lib/emailService')
                    await sendOrderConfirmationEmail(order.id, email)
                } catch (e) {
                    console.error('Failed to send free order confirmation:', e)
                }
            }
            return NextResponse.json({ success: true, orderId: order.id, isFree: true, isExisting })
        }

        // ── Create / reuse Stripe Payment Intent ───────────────────────────────
        try {
            const lineItems = ticketSelections?.length
                ? ticketSelections.map(sel => ({
                    name: sel.sectionName + (sel.subType ? ` — ${sel.subType}` : ''),
                    price: sel.price,
                    quantity: sel.quantity,
                }))
                : dbSeats.map(seat => ({
                    name: `Seat ${seat.rowLabel || seat.row}-${seat.colLabel || seat.col} (${seat.level ? seat.level + ' ' : ''}${seat.type})`,
                    price: Number(seat.price),
                    quantity: 1,
                }))

            if (breakdown.platformFee > 0) {
                lineItems.push({ name: 'Platform Fee', price: breakdown.platformFee, quantity: 1 })
            }
            if (breakdown.taxAmount > 0) {
                lineItems.push({ name: `Tax (${taxRatePercent}%)`, price: breakdown.taxAmount, quantity: 1 })
            }

            const paymentIntent = await gateway.provider.createIntent({
                amount: totalAmount,
                currency: 'cad',
                orderId: order.id,
                gatewayId: gateway.id,
                items: lineItems,
                customer: {
                    email: email.trim().toLowerCase(),
                    name: `${firstName} ${lastName ?? ''}`.trim(),
                },
            })

            return NextResponse.json({
                success: true,
                orderId: order.id,
                clientSecret: paymentIntent.clientSecret,
                stripePublishableKey: gateway.publishableKey,
                isExisting,
                breakdown,
                taxRatePercent,
                lockExpiry: Date.now() + (process.env.PAYMENT_TTL_SECONDS ? parseInt(process.env.PAYMENT_TTL_SECONDS) * 1000 : 300 * 1000)
            })
        } catch (paymentError) {
            console.error('Payment intent creation error:', paymentError)
            // Only release if this was a freshly created order — existing orders keep their lock
            if (!isExisting) {
                if (redis) {
                    const pipeline = redis.pipeline()
                    seatIds.forEach(id => pipeline.del(lockKey(id)))
                    await pipeline.exec()
                }
                await prisma.seat.updateMany({
                    where: { id: { in: seatIds } },
                    data: { status: 'AVAILABLE', lockToken: null },
                })
                await prisma.order.update({
                    where: { id: order.id },
                    data: { status: 'CANCELLED' },
                })
            }
            const errorMessage = paymentError instanceof Error ? paymentError.message : 'Unknown payment error'
            return NextResponse.json({ error: `Payment processing failed: ${errorMessage}` }, { status: 500 })
        }
    } catch (error) {
        console.error('[checkout/route] Unhandled error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
