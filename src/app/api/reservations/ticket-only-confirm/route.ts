import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { safeCompare } from '@/lib/encryption'

const MAX_ATTEMPTS = 5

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
        const { otpId, code, firstName, lastName, email } = body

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

        // Re-validate capacity atomically
        const event = await prisma.event.findUnique({
            where: { id: otp.eventId },
            select: { ticketTypes: true } as any,
        }) as any

        const ticketTypesConfig = (event?.ticketTypes as { name: string; maxTickets: number }[]) || []

        const confirmedOrders = await prisma.order.findMany({
            where: { eventId: otp.eventId, status: { in: ['PENDING', 'CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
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
            requestedByType[sel.name] = (requestedByType[sel.name] || 0) + sel.quantity
        }
        for (const [typeName, totalRequested] of Object.entries(requestedByType)) {
            const typeConfig = ticketTypesConfig.find(t => t.name === typeName)
            const available = (typeConfig?.maxTickets ?? 0) - (soldCounts[typeName] || 0)
            if (totalRequested > available) {
                await prisma.reservationOtp.update({ where: { id: otpId }, data: { verified: true } })
                return NextResponse.json({
                    error: `Sorry, "${typeName}" tickets just sold out. Please start over.`,
                }, { status: 409 })
            }
        }

        const name = `${firstName} ${lastName ?? ''}`.trim()
        const totalQty = ticketSelections.reduce((sum, t) => sum + t.quantity, 0)

        const result = await prisma.$transaction(async (tx) => {
            // Atomically claim the OTP — only the first concurrent request wins.
            // PostgreSQL's row-level lock on UPDATE ensures exactly one transaction
            // flips verified from false→true; all others get count=0 and are rejected.
            const claimed = await tx.reservationOtp.updateMany({
                where: { id: otpId, verified: false },
                data: { verified: true },
            })
            if (claimed.count === 0) {
                throw new Error('OTP_ALREADY_USED')
            }

            const order = await tx.order.create({
                data: {
                    name,
                    email,
                    eventId: otp.eventId,
                    total: 0,
                    status: 'CONFIRMED',
                    isFree: true,
                    itemCount: totalQty,
                    seatIds: [],
                    ticketSelections: ticketSelections as any,
                    createdBy: null,
                    updatedBy: null,
                } as any,
            })

            return order
        })

        try {
            const { sendOrderConfirmationEmail } = require('@/lib/emailService')
            await sendOrderConfirmationEmail(result.id, email)
        } catch (e) {
            console.error('Failed to send ticket-only confirmation email:', e)
        }

        return NextResponse.json({ success: true, orderId: result.id })
    } catch (error: any) {
        if (error?.message === 'OTP_ALREADY_USED') {
            return NextResponse.json({ error: 'This code has already been used.' }, { status: 409 })
        }
        console.error('Ticket-only OTP confirm error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
