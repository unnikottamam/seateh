import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { redis, lockKey } from '@/lib/redis'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { resolveGatewayForEvent } from '@/lib/payments/gateway-resolver'

interface SeatTicketSelection {
    sectionName: string
    subType: string
    price: number
    quantity: number
    requiresSeat: boolean
}

interface CheckoutRequest {
    name: string
    email: string
    seats: { id: string; eventId: string; row: number; col: number; type: string }[]
    lockToken: string
    ticketSelections?: SeatTicketSelection[]
}

export async function POST(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() })
        const body: CheckoutRequest = await request.json()
        const { name, email, seats, lockToken, ticketSelections } = body

        if (!seats || seats.length === 0) {
            return NextResponse.json({ error: 'No seats selected' }, { status: 400 })
        }

        const seatIds = seats.map(s => s.id)
        const eventId = seats[0]?.eventId

        if (!eventId) {
            return NextResponse.json({ error: 'Missing event information' }, { status: 400 })
        }

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { isFree: true, name: true },
        })

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

        const dbSeats = await prisma.seat.findMany({ where: { id: { in: seatIds } } })

        const invalid = dbSeats.filter(s =>
            s.status !== 'AVAILABLE' && (s.status === 'LOCKED' && s.lockToken !== lockToken) || s.status === 'SOLD'
        )
        if (invalid.length > 0 || dbSeats.length !== seatIds.length) {
            return NextResponse.json({ error: 'Some seats are no longer available', seats: invalid }, { status: 409 })
        }

        const totalAmount = event.isFree
            ? 0
            : ticketSelections?.length
                ? ticketSelections.reduce((sum, sel) => sum + sel.price * sel.quantity, 0)
                : dbSeats.reduce((sum, s) => sum + Number(s.price), 0)

        // For free events: short-circuit — CheckoutForm handles OTP flow separately
        // This path only handles paid events
        if (event.isFree) {
            return NextResponse.json({ error: 'Use /api/reservations/request-otp for free events' }, { status: 400 })
        }

        // Paid event: resolve payment gateway
        const gateway = await resolveGatewayForEvent(eventId)
        if (!gateway) {
            return NextResponse.json({
                error: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
                message: 'This organization has not set up a payment gateway. Tickets cannot be purchased at this time.',
            }, { status: 402 })
        }

        const order = await prisma.order.create({
            data: {
                name: session?.user?.name || name,
                email: session?.user?.email || email,
                userId: session?.user?.id || null,
                eventId,
                total: totalAmount,
                status: 'PENDING',
                isFree: false,
                itemCount: seats.length,
                seatIds,
                createdBy: session?.user?.id || null,
                updatedBy: session?.user?.id || null,
                ...(ticketSelections?.length ? { ticketSelections: ticketSelections as any } : {}),
            },
        })

        try {
            const lineItems = ticketSelections?.length
                ? ticketSelections.map(sel => ({
                    name: `${sel.sectionName} — ${sel.subType}`,
                    price: sel.price,
                    quantity: sel.quantity,
                }))
                : dbSeats.map(seat => ({
                    name: `Seat ${seat.rowLabel || seat.row}-${seat.colLabel || seat.col} (${seat.level ? seat.level + ' ' : ''}${seat.type})`,
                    price: Number(seat.price),
                    quantity: 1,
                }))

            const paymentIntent = await gateway.provider.createIntent({
                amount: totalAmount,
                currency: 'cad',
                orderId: order.id,
                gatewayId: gateway.id,
                items: lineItems,
                customer: {
                    email: session?.user?.email || email,
                    name: session?.user?.name || name,
                },
            })

            return NextResponse.json({
                success: true,
                orderId: order.id,
                clientSecret: paymentIntent.clientSecret,
                stripePublishableKey: gateway.publishableKey,
            })
        } catch (paymentError) {
            console.error('Payment error:', paymentError)
            if (redis) {
                const pipeline = redis.pipeline()
                seatIds.forEach(id => pipeline.del(lockKey(id)))
                await pipeline.exec()
            }
            await prisma.seat.updateMany({
                where: { id: { in: seatIds } },
                data: { status: 'AVAILABLE', lockToken: null },
            })
            return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 })
        }
    } catch (error) {
        console.error(error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
