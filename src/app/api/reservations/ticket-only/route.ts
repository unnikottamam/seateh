import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { mailer } from '@/lib/mailer'
import crypto from 'crypto'

const MAX_OTPS_PER_10_MIN = 3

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
            select: { isFree: true, name: true, ticketTypes: true, ordersClosed: true, ordersCloseAt: true } as any,
        }) as any

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
        if (!event.isFree) return NextResponse.json({ error: 'This event is not free' }, { status: 400 })

        // Orders-closed gate
        if (event.ordersClosed) {
            return NextResponse.json({ error: 'Orders for this event are closed' }, { status: 403 })
        }
        const ordersCloseAt: Date | null = event.ordersCloseAt ?? null
        if (ordersCloseAt && new Date() >= ordersCloseAt) {
            return NextResponse.json({ error: 'Ticket sales for this event have ended' }, { status: 403 })
        }


        // Validate capacity for each requested ticket type
        const ticketTypesConfig = extractTicketTypesConfig(event.ticketTypes)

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

        // Aggregate requested quantities by parent type name (sub-types share the same pool)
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
