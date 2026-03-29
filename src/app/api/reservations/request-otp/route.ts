import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { redis, lockKey } from '@/lib/redis'
import { mailer } from '@/lib/mailer'
import crypto from 'crypto'

const MAX_OTPS_PER_10_MIN = 3

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { eventId, email, firstName, lastName, seatIds, lockToken, ticketSelections } = body

        if (!eventId || !email || !firstName || !seatIds?.length || !lockToken) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { isFree: true, name: true, ordersClosed: true, ordersCloseAt: true } as any,
        })

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
        if (!(event as any).isFree) return NextResponse.json({ error: 'This event is not free' }, { status: 400 })

        // Orders-closed gate
        if ((event as any).ordersClosed) {
            return NextResponse.json({ error: 'Orders for this event are closed' }, { status: 403 })
        }
        const ordersCloseAt: Date | null = (event as any).ordersCloseAt ?? null
        if (ordersCloseAt && new Date() >= ordersCloseAt) {
            return NextResponse.json({ error: 'Ticket sales for this event have ended' }, { status: 403 })
        }

        // Verify seats are still locked under this token
        const seats = await prisma.seat.findMany({
            where: { id: { in: seatIds }, status: 'LOCKED', lockToken },
        })

        if (seats.length !== seatIds.length) {
            return NextResponse.json({ error: 'Some seats are no longer held. Please restart the reservation process.' }, { status: 409 })
        }

        // Rate limit: max 3 OTPs per email+event per 10 minutes
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
        const recentOtps = await prisma.reservationOtp.count({
            where: { email, eventId, createdAt: { gte: tenMinutesAgo } },
        })
        if (recentOtps >= MAX_OTPS_PER_10_MIN) {
            return NextResponse.json({ error: 'Too many attempts. Please wait 10 minutes and try again.' }, { status: 429 })
        }

        // Invalidate any previous unverified OTPs for this email+event
        await prisma.reservationOtp.updateMany({
            where: { email, eventId, verified: false },
            data: { verified: true, attempts: 99 }, // mark invalid without deleting
        })

        // Generate 6-digit OTP
        const code = crypto.randomInt(100000, 999999).toString()
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

        const otp = await prisma.reservationOtp.create({
            data: {
                email,
                code,
                seatIds,
                eventId,
                lockToken,
                expiresAt,
                ...(ticketSelections ? { ticketSelections } : {}),
            },
        })

        const name = `${firstName} ${lastName}`.trim()
        await mailer.sendReservationOTP(email, code, (event as any).name as string, seatIds.length)

        return NextResponse.json({ otpId: otp.id, expiresAt: expiresAt.toISOString() })
    } catch (error) {
        console.error('OTP request error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
