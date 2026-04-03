/**
 * POST /api/checkout/ticket
 *
 * General Admission / Ticket-only event checkout (paid events only).
 * Security measures:
 *  - Idempotent: returns existing PENDING order if one exists for same email+selections within 10 min
 *  - Postgres advisory lock (pg_advisory_xact_lock) serialises concurrent capacity checks
 *  - Capacity re-validated inside the DB transaction (prevents TOCTOU overselling)
 *  - PENDING orders count against available capacity for 10 minutes
 */

import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { resolveGatewayForEvent } from '@/lib/payments/gateway-resolver'
import { getOrCreateTicketOrder, type OrderTicketSelection } from '@/lib/checkout/order-manager'
import { calculateBreakdown } from '@/lib/feeCalculator'

function extractTicketTypesConfig(raw: unknown): { name: string; maxTickets: number }[] {
    if (!raw) return []
    if (Array.isArray(raw)) return raw as { name: string; maxTickets: number }[]
    const cfg = raw as any
    if (cfg.version === 2 && Array.isArray(cfg.ticketTypes)) return cfg.ticketTypes
    return []
}

export async function POST(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() })
        const body = await request.json()
        const { firstName, lastName, email, phone, eventId, ticketSelections } = body as {
            firstName: string
            lastName: string
            email: string
            phone: string
            eventId: string
            ticketSelections: OrderTicketSelection[]
        }

        // ── Input validation ───────────────────────────────────────────────────
        if (!firstName?.trim() || !email?.trim()) {
            return NextResponse.json({ error: 'First name and email are required' }, { status: 400 })
        }
        if (!eventId || !ticketSelections?.length) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const totalQty = ticketSelections.reduce((sum, t) => sum + t.quantity, 0)
        if (totalQty < 1) {
            return NextResponse.json({ error: 'Select at least one ticket' }, { status: 400 })
        }

        // ── Fetch event ────────────────────────────────────────────────────────
        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { isFree: true, name: true, ticketTypes: true, eventType: true, feePaidBy: true, taxPaidBy: true, taxProvinceCode: true } as any,
        }) as any

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
        if (event.isFree) return NextResponse.json({ error: 'Use /api/reservations/ticket-only for free events' }, { status: 400 })

        const ticketTypesConfig = extractTicketTypesConfig(event.ticketTypes)

        // Validate requested ticket types exist
        for (const sel of ticketSelections) {
            if (!ticketTypesConfig.find(t => t.name === sel.name)) {
                return NextResponse.json({ error: `Unknown ticket type: ${sel.name}` }, { status: 400 })
            }
        }

        // ── Resolve payment gateway ────────────────────────────────────────────
        const gateway = await resolveGatewayForEvent(eventId)
        if (!gateway) {
            return NextResponse.json({
                error: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
                message: 'This organization has not set up a payment gateway.',
            }, { status: 402 })
        }

        const subtotal = ticketSelections.reduce((sum, t) => sum + t.price * t.quantity, 0)
        const totalQty2 = ticketSelections.reduce((sum, t) => sum + t.quantity, 0)

        // Resolve tax rate from DB
        let taxRatePercent = 0
        if (event.taxProvinceCode && event.taxPaidBy === 'ATTENDEE') {
            try {
                const taxRow = await prisma.$queryRaw<{ total_rate: number }[]>`
                    SELECT total_rate FROM tax_rates WHERE province_code = ${event.taxProvinceCode} LIMIT 1
                `
                taxRatePercent = taxRow[0]?.total_rate ?? 0
            } catch { /* treat as 0 */ }
        }

        const breakdown = calculateBreakdown({
            subtotal,
            ticketCount: totalQty2,
            eventType: event.eventType ?? 'TICKET_ONLY',
            feePaidBy: event.feePaidBy ?? 'ATTENDEE',
            taxPaidBy: event.taxPaidBy ?? 'ATTENDEE',
            taxRatePercent,
        })
        const totalAmount = breakdown.total

        // ── Get-or-Create order (idempotent, advisory-locked for capacity) ─────
        let order: any
        let isExisting = false

        try {
            const result = await getOrCreateTicketOrder(
                {
                    firstName: firstName.trim(),
                    lastName: (lastName ?? '').trim() || 'N/A',
                    email: email.trim().toLowerCase(),
                    phone,
                    eventId,
                    subtotal: breakdown.subtotal,
                    platformFee: breakdown.platformFee,
                    taxAmount: breakdown.taxAmount,
                    totalAmount,
                    totalQty,
                    ticketSelections,
                    userId: session?.user?.id ?? null,
                },
                ticketTypesConfig
            )
            order = result.order
            isExisting = result.isExisting
        } catch (err: any) {
            if (err.message === 'CAPACITY_EXCEEDED') {
                const msg = err.available === 0
                    ? `"${err.typeName}" tickets are sold out.`
                    : `Only ${err.available} ticket${err.available !== 1 ? 's' : ''} remaining for "${err.typeName}".`
                return NextResponse.json({ error: msg }, { status: 409 })
            }
            throw err
        }

        // ── Fast-path for $0 orders (e.g. 100% discount or free ticket tier) ───
        if (totalAmount === 0) {
            if (!isExisting) {
                await prisma.order.update({ where: { id: order.id }, data: { status: 'CONFIRMED', isFree: true } })
                try {
                    const { sendOrderConfirmationEmail } = await import('@/lib/emailService')
                    await sendOrderConfirmationEmail(order.id, email)
                } catch (e) {
                    console.error('Failed to send free order confirmation:', e)
                }
            }
            return NextResponse.json({ success: true, orderId: order.id, isFree: true, isExisting })
        }

        // ── Create Stripe Payment Intent ───────────────────────────────────────
        const stripeItems = ticketSelections.map(sel => ({
            name: (sel.categoryLabel || sel.subType)
                ? `${sel.name} — ${sel.categoryLabel || sel.subType}`
                : `${sel.name} Ticket`,
            price: sel.price,
            quantity: sel.quantity,
        }))
        if (breakdown.platformFee > 0) {
            stripeItems.push({ name: 'Platform Fee', price: breakdown.platformFee, quantity: 1 })
        }
        if (breakdown.taxAmount > 0) {
            stripeItems.push({ name: `Tax (${taxRatePercent}%)`, price: breakdown.taxAmount, quantity: 1 })
        }

        const paymentIntent = await gateway.provider.createIntent({
            amount: totalAmount,
            currency: 'cad',
            orderId: order.id,
            gatewayId: gateway.id,
            items: stripeItems,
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
    } catch (error) {
        console.error('[checkout/ticket] Unhandled error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
