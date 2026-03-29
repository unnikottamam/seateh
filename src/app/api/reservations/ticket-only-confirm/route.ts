import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { safeCompare } from '@/lib/encryption'

const MAX_ATTEMPTS = 5
const PENDING_TTL_MS = 15 * 60 * 1000

interface TicketSelection {
    name: string
    subType?: string
    price: number
    quantity: number
    requiresSeat?: boolean
}

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { otpId, code, firstName, lastName, email, phone } = body

        if (!otpId || !code || !firstName || !email) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const otp = await prisma.reservationOtp.findUnique({ where: { id: otpId } }) as any

        if (!otp) return NextResponse.json({ error: 'Invalid code' }, { status: 400 })
        if (otp.verified) return NextResponse.json({ error: 'This code has already been used' }, { status: 400 })
        if (otp.attempts >= MAX_ATTEMPTS) return NextResponse.json({ error: 'Too many failed attempts. Please request a new code.' }, { status: 429 })
        if (new Date() > otp.expiresAt) return NextResponse.json({ error: 'Code has expired. Please request a new one.' }, { status: 400 })

        await prisma.reservationOtp.update({
            where: { id: otpId },
            data: { attempts: { increment: 1 } },
        })

        if (!safeCompare(code.trim(), otp.code)) {
            const remaining = MAX_ATTEMPTS - (otp.attempts + 1)
            return NextResponse.json({
                error: `Incorrect code. ${remaining > 0 ? `${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.` : 'No more attempts — please request a new code.'}`,
            }, { status: 400 })
        }

        const ticketSelections = otp.ticketSelections as TicketSelection[] | null
        if (!ticketSelections || ticketSelections.length === 0) {
            return NextResponse.json({ error: 'No ticket selection found' }, { status: 400 })
        }

        const event = await prisma.event.findUnique({
            where: { id: otp.eventId },
            select: { ticketTypes: true } as any,
        }) as any

        const ticketTypesConfig = (event?.ticketTypes as { name: string; maxTickets: number }[]) || []

        const requestedByType: Record<string, number> = {}
        for (const sel of ticketSelections) {
            requestedByType[sel.name] = (requestedByType[sel.name] || 0) + sel.quantity
        }

        const totalQty = ticketSelections.reduce((sum, t) => sum + t.quantity, 0)

        // ── Atomic OTP claim + capacity check + order creation ─────────────────
        // The advisory lock on the event's checkout prevents the TOCTOU race where
        // two users confirm their OTP simultaneously and both pass the capacity check.
        let result: any
        try {
            result = await prisma.$transaction(async (tx) => {
                // Serialise all checkouts for this event
                await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`checkout:${otp.eventId}`}))`

                // Atomically claim the OTP — only the first concurrent request wins
                const claimed = await tx.reservationOtp.updateMany({
                    where: { id: otpId, verified: false },
                    data: { verified: true },
                })
                if (claimed.count === 0) {
                    throw new Error('OTP_ALREADY_USED')
                }

                // Re-count inside the lock with TTL-aware PENDING filter
                const soldOrders = await (tx as any).order.findMany({
                    where: {
                        eventId: otp.eventId,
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
                    const typeConfig = ticketTypesConfig.find(t => t.name === typeName)
                    const available = (typeConfig?.maxTickets ?? 0) - (soldCounts[typeName] || 0)
                    if (totalRequested > available) {
                        const err = new Error('CAPACITY_EXCEEDED') as any
                        err.typeName = typeName
                        err.available = available
                        throw err
                    }
                }

                const order = await (tx as any).order.create({
                    data: {
                        firstName,
                        lastName: lastName || '',
                        email,
                        phone: phone || '8888888888',
                        eventId: otp.eventId,
                        total: 0,
                        status: 'CONFIRMED',
                        isFree: true,
                        itemCount: totalQty,
                        seatIds: [],
                        ticketSelections: ticketSelections as any,
                        createdBy: null,
                        updatedBy: null,
                    },
                })

                return order
            })
        } catch (err: any) {
            if (err.message === 'OTP_ALREADY_USED') {
                return NextResponse.json({ error: 'This code has already been used.' }, { status: 409 })
            }
            if (err.message === 'CAPACITY_EXCEEDED') {
                const msg = err.available === 0
                    ? `Sorry, "${err.typeName}" tickets are sold out.`
                    : `Sorry, only ${err.available} ticket${err.available !== 1 ? 's' : ''} remaining for "${err.typeName}". Please start over.`
                return NextResponse.json({ error: msg }, { status: 409 })
            }
            throw err
        }

        try {
            const { sendOrderConfirmationEmail } = require('@/lib/emailService')
            await sendOrderConfirmationEmail(result.id, email)
        } catch (e) {
            console.error('Failed to send ticket-only confirmation email:', e)
        }

        return NextResponse.json({ success: true, orderId: result.id })
    } catch (error: any) {
        console.error('Ticket-only OTP confirm error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
