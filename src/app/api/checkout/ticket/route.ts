import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { resolveGatewayForEvent } from '@/lib/payments/gateway-resolver'

interface TicketSelection {
    name: string
    subType?: string
    categoryLabel?: string
    price: number
    quantity: number
    requiresSeat?: boolean
}

// Only count PENDING orders within this window (matches sold-counts API)
const PENDING_TTL_MS = 15 * 60 * 1000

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
        const { name, email, eventId, ticketSelections } = body as {
            name: string
            email: string
            eventId: string
            ticketSelections: TicketSelection[]
        }

        if (!eventId || !ticketSelections?.length) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const totalQty = ticketSelections.reduce((sum, t) => sum + t.quantity, 0)
        if (totalQty < 1) {
            return NextResponse.json({ error: 'Select at least one ticket' }, { status: 400 })
        }

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { isFree: true, name: true, ticketTypes: true } as any,
        }) as any

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
        if (event.isFree) return NextResponse.json({ error: 'Use /api/reservations/ticket-only for free events' }, { status: 400 })

        const ticketTypesConfig = extractTicketTypesConfig(event.ticketTypes)

        // Validate that all requested types exist before acquiring lock
        const requestedByType: Record<string, number> = {}
        for (const sel of ticketSelections) {
            if (!ticketTypesConfig.find(t => t.name === sel.name)) {
                return NextResponse.json({ error: `Unknown ticket type: ${sel.name}` }, { status: 400 })
            }
            requestedByType[sel.name] = (requestedByType[sel.name] || 0) + sel.quantity
        }

        // Resolve payment gateway before entering the transaction
        const gateway = await resolveGatewayForEvent(eventId)
        if (!gateway) {
            return NextResponse.json({
                error: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
                message: 'This organization has not set up a payment gateway.',
            }, { status: 402 })
        }

        const totalAmount = ticketSelections.reduce((sum, t) => sum + t.price * t.quantity, 0)

        // ── Atomic capacity check + order creation ─────────────────────────────
        // pg_advisory_xact_lock serialises concurrent checkouts for the same event.
        // Only one transaction at a time can pass through the capacity check and
        // create the PENDING order, preventing the TOCTOU race condition where two
        // users simultaneously see "2 left" and both successfully book those 2 tickets.
        let order: any
        try {
            order = await prisma.$transaction(async (tx) => {
                // Acquire an exclusive advisory lock scoped to this event's checkout.
                // Released automatically when the transaction ends (commit or rollback).
                await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`checkout:${eventId}`}))`

                // Re-count inside the lock — this is the authoritative capacity check.
                const soldOrders = await (tx as any).order.findMany({
                    where: {
                        eventId,
                        OR: [
                            { status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
                            { status: 'PENDING', createdAt: { gte: new Date(Date.now() - PENDING_TTL_MS) } },
                        ],
                    },
                    select: { ticketSelections: true },
                })

                const soldCounts: Record<string, number> = {}
                soldOrders.forEach((o: any) => {
                    const sels = o.ticketSelections as TicketSelection[] | null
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
                        name,
                        email,
                        userId: session?.user?.id || null,
                        eventId,
                        total: totalAmount,
                        status: 'PENDING',
                        isFree: false,
                        itemCount: totalQty,
                        seatIds: [],
                        ticketSelections: ticketSelections as any,
                        createdBy: session?.user?.id || null,
                        updatedBy: session?.user?.id || null,
                    },
                })
            })
        } catch (err: any) {
            if (err.message === 'CAPACITY_EXCEEDED') {
                const msg = err.available === 0
                    ? `"${err.typeName}" tickets are sold out.`
                    : `Only ${err.available} ticket${err.available !== 1 ? 's' : ''} remaining for "${err.typeName}".`
                return NextResponse.json({ error: msg }, { status: 409 })
            }
            throw err
        }

        const paymentIntent = await gateway.provider.createIntent({
            amount: totalAmount,
            currency: 'cad',
            orderId: order.id,
            gatewayId: gateway.id,
            items: ticketSelections.map(sel => ({
                name: (sel.categoryLabel || sel.subType) ? `${sel.name} — ${sel.categoryLabel || sel.subType}` : `${sel.name} Ticket`,
                price: sel.price,
                quantity: sel.quantity,
            })),
            customer: { email, name },
        })

        return NextResponse.json({
            success: true,
            orderId: order.id,
            clientSecret: paymentIntent.clientSecret,
            stripePublishableKey: gateway.publishableKey,
        })
    } catch (error) {
        console.error('Ticket-only checkout error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
