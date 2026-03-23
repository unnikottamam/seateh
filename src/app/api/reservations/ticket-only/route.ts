import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { mailer } from '@/lib/mailer'
import crypto from 'crypto'

const MAX_OTPS_PER_10_MIN = 3

interface TicketSelection {
    name: string
    price: number
    quantity: number
}

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { eventId, email, firstName, lastName, ticketSelections } = body as {
            eventId: string
            email: string
            firstName: string
            lastName: string
            ticketSelections: TicketSelection[]
        }

        if (!eventId || !email || !firstName || !ticketSelections?.length) {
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
        if (!event.isFree) return NextResponse.json({ error: 'This event is not free' }, { status: 400 })

        // Validate capacity for each requested ticket type
        const ticketTypesConfig = (event.ticketTypes as { name: string; maxTickets: number }[]) || []

        const confirmedOrders = await prisma.order.findMany({
            where: { eventId, status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
            select: { ticketSelections: true } as any,
        }) as any[]

        const soldCounts: Record<string, number> = {}
        confirmedOrders.forEach((order: any) => {
            const sels = order.ticketSelections as TicketSelection[] | null
            sels?.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity
            })
        })

        for (const sel of ticketSelections) {
            const typeConfig = ticketTypesConfig.find(t => t.name === sel.name)
            if (!typeConfig) {
                return NextResponse.json({ error: `Unknown ticket type: ${sel.name}` }, { status: 400 })
            }
            const available = typeConfig.maxTickets - (soldCounts[sel.name] || 0)
            if (sel.quantity > available) {
                return NextResponse.json({
                    error: `Only ${available} ticket(s) remaining for "${sel.name}"`,
                }, { status: 409 })
            }
        }

        // Rate limit: max 3 OTPs per email+event per 10 minutes
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
        const recentOtps = await prisma.reservationOtp.count({
            where: { email, eventId, createdAt: { gte: tenMinutesAgo } },
        })
        if (recentOtps >= MAX_OTPS_PER_10_MIN) {
            return NextResponse.json({ error: 'Too many attempts. Please wait 10 minutes and try again.' }, { status: 429 })
        }

        // Invalidate previous unverified OTPs
        await prisma.reservationOtp.updateMany({
            where: { email, eventId, verified: false },
            data: { verified: true, attempts: 99 },
        })

        const code = crypto.randomInt(100000, 999999).toString()
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

        const otp = await prisma.reservationOtp.create({
            data: {
                email,
                code,
                seatIds: [],
                eventId,
                lockToken: null,
                ticketSelections: ticketSelections as any,
                expiresAt,
            } as any,
        })

        await mailer.sendReservationOTP(email, code, event.name, totalQty)

        return NextResponse.json({ otpId: otp.id, expiresAt: expiresAt.toISOString() })
    } catch (error) {
        console.error('Ticket-only OTP request error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
