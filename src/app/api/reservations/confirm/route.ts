import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { redis, lockKey } from '@/lib/redis'
import { safeCompare } from '@/lib/encryption'

const MAX_ATTEMPTS = 5

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const { otpId, code, firstName, lastName, email, phone } = body

        if (!otpId || !code || !firstName || !email) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const otp = await prisma.reservationOtp.findUnique({ where: { id: otpId } })

        if (!otp) return NextResponse.json({ error: 'Invalid code' }, { status: 400 })
        if (otp.verified) return NextResponse.json({ error: 'This code has already been used' }, { status: 400 })
        if (otp.attempts >= MAX_ATTEMPTS) return NextResponse.json({ error: 'Too many failed attempts. Please request a new code.' }, { status: 429 })
        if (new Date() > otp.expiresAt) return NextResponse.json({ error: 'Code has expired. Please request a new one.' }, { status: 400 })

        // Increment attempt count first (prevent parallel brute-force)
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

        // Verify seats are still locked under the original token
        const seats = await prisma.seat.findMany({
            where: { id: { in: otp.seatIds }, status: 'LOCKED', lockToken: otp.lockToken },
        })

        if (seats.length !== otp.seatIds.length) {
            await prisma.reservationOtp.update({ where: { id: otpId }, data: { verified: true } })
            return NextResponse.json({ error: 'Your seat hold expired. Please start the reservation again.' }, { status: 409 })
        }

        // Create order + mark seats SOLD + atomically claim OTP in a transaction.
        // updateMany WHERE verified=false is the idempotency gate — PostgreSQL's row-level
        // lock ensures only one concurrent request flips the flag; the rest get count=0.
        const result = await prisma.$transaction(async (tx) => {
            const claimed = await tx.reservationOtp.updateMany({
                where: { id: otpId, verified: false },
                data: { verified: true },
            })
            if (claimed.count === 0) {
                throw new Error('OTP_ALREADY_USED')
            }

            const order = await tx.order.create({
                data: {
                    firstName,
                    lastName: lastName || '',
                    email,
                    phone: phone || '8888888888',
                    eventId: otp.eventId,
                    total: 0,
                    status: 'CONFIRMED',
                    isFree: true,
                    itemCount: otp.seatIds.length,
                    seatIds: otp.seatIds,
                    createdBy: null,
                    updatedBy: null,
                    ...(otp.ticketSelections ? { ticketSelections: otp.ticketSelections } : {}),
                },
            })

            await tx.seat.updateMany({
                where: { id: { in: otp.seatIds } },
                data: { status: 'SOLD', orderId: order.id, lockToken: null },
            })

            return order
        })

        // Clear Redis locks
        if (redis) {
            const pipeline = redis.pipeline()
            otp.seatIds.forEach(id => pipeline.del(lockKey(id)))
            await pipeline.exec()
        }

        // Send confirmation email (same as paid orders)
        try {
            const { sendOrderConfirmationEmail } = require('@/lib/emailService')
            await sendOrderConfirmationEmail(result.id, email)
        } catch (e) {
            console.error('Failed to send free reservation confirmation:', e)
        }

        return NextResponse.json({ success: true, orderId: result.id })
    } catch (error: any) {
        if (error?.message === 'OTP_ALREADY_USED') {
            return NextResponse.json({ error: 'This code has already been used.' }, { status: 409 })
        }
        console.error('OTP confirm error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
