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

        // Validate capacity
        const ticketTypesConfig = extractTicketTypesConfig(event.ticketTypes)

        const confirmedOrders = await prisma.order.findMany({
            where: { eventId, status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED', 'PENDING'] } },
            select: { ticketSelections: true } as any,
        }) as any[]

        const soldCounts: Record<string, number> = {}
        confirmedOrders.forEach((order: any) => {
            const sels = order.ticketSelections as TicketSelection[] | null
            sels?.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity
            })
        })

        // Aggregate by parent type name (sub-types share the same capacity pool)
        const requestedByType: Record<string, number> = {}
        for (const sel of ticketSelections) {
            if (!ticketTypesConfig.find(t => t.name === sel.name)) {
                return NextResponse.json({ error: `Unknown ticket type: ${sel.name}` }, { status: 400 })
            }
            requestedByType[sel.name] = (requestedByType[sel.name] || 0) + sel.quantity
        }
        for (const [typeName, totalRequested] of Object.entries(requestedByType)) {
            const typeConfig = ticketTypesConfig.find(t => t.name === typeName)!
            const available = typeConfig.maxTickets - (soldCounts[typeName] || 0)
            if (totalRequested > available) {
                return NextResponse.json({
                    error: `Only ${available} ticket(s) remaining for "${typeName}"`,
                }, { status: 409 })
            }
        }

        // Resolve payment gateway
        const gateway = await resolveGatewayForEvent(eventId)
        if (!gateway) {
            return NextResponse.json({
                error: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
                message: 'This organization has not set up a payment gateway.',
            }, { status: 402 })
        }

        const totalAmount = ticketSelections.reduce((sum, t) => sum + t.price * t.quantity, 0)
        const customerName = session?.user?.name || name
        const customerEmail = session?.user?.email || email

        const order = await prisma.order.create({
            data: {
                name: customerName,
                email: customerEmail,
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
            } as any,
        })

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
            customer: {
                email: customerEmail,
                name: customerName,
            },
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
