import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redis, lockKey } from '@/lib/redis';

const ALLOWED_ROLES = ['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'];

export async function POST(request: Request) {
    try {
        // 1. Auth check
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !ALLOWED_ROLES.includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { seatIds, eventId, customerName, customerEmail, amountPaid } = await request.json();

        if (!seatIds || !Array.isArray(seatIds) || seatIds.length === 0) {
            return NextResponse.json({ error: 'No seats selected' }, { status: 400 });
        }
        if (!eventId) {
            return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });
        }
        if (!customerName || !customerName.trim()) {
            return NextResponse.json({ error: 'Patron name is required' }, { status: 400 });
        }

        // Fallback email to the logged-in user's email if none provided
        const resolvedEmail = customerEmail?.trim() || session.user.email || null;

        // 2. Use a transaction to atomically check availability & write
        const result = await prisma.$transaction(async (tx: any) => {
            // Fetch the seats inside the transaction (for a consistent read)
            const seats = await tx.seat.findMany({
                where: { id: { in: seatIds }, eventId }
            });

            if (seats.length !== seatIds.length) {
                throw new Error('One or more seats not found for this event.');
            }

            // 3. Check each seat - fail if SOLD or LOCKED by someone else
            for (const seat of seats) {
                if (seat.status === 'SOLD') {
                    throw new Error(`Seat at row ${seat.row}, col ${seat.col} is already booked.`);
                }

                if (seat.status === 'LOCKED') {
                    // Check Redis to see if the lock is real and held by another session
                    if (redis) {
                        const lockHolder = await redis.get(lockKey(seat.id));
                        if (lockHolder) {
                            // Lock is still active in Redis — someone else holds it
                            throw new Error(`Seat at row ${seat.row}, col ${seat.col} is currently locked by another user. Please wait a moment and try again.`);
                        }
                        // If no Redis entry, the lock has expired - we can proceed
                    } else {
                        // No Redis available — be conservative and reject locked seats
                        throw new Error(`Seat at row ${seat.row}, col ${seat.col} is temporarily locked.`);
                    }
                }
            }

            // 4. Create the manual reservation order
            const orderId = `ord_${Math.random().toString(36).substring(2, 12)}`;
            const order = await tx.order.create({
                data: {
                    id: orderId,
                    name: customerName.trim(),
                    email: resolvedEmail,
                    userId: session.user.id,
                    eventId,
                    total: Number(amountPaid) || 0,
                    status: 'MANUAL_RESERVED',
                    itemCount: seatIds.length,
                    seatIds,
                    createdBy: session.user.id,
                    updatedBy: session.user.id,
                }
            });

            // 5. Mark all seats as SOLD, link to this order
            await tx.seat.updateMany({
                where: { id: { in: seatIds } },
                data: {
                    status: 'SOLD',
                    orderId: order.id,
                    lockToken: null,
                    updatedBy: (session.user as any).id,
                }
            });

            // 6. Clean up any Redis locks for these seats (they may have been in LOCKED state)
            if (redis) {
                const pipeline = redis.pipeline();
                seatIds.forEach((id: string) => pipeline.del(lockKey(id)));
                await pipeline.exec();
            }

            return { order, seatCount: seatIds.length };
        });

        return NextResponse.json({
            success: true,
            message: `Successfully reserved ${result.seatCount} seats.`,
            orderId: result.order.id,
        });

    } catch (error: any) {
        console.error('Admin Reserve API Error:', error);
        // Translate known transaction errors to user-friendly messages
        const userMessage = error.message?.includes('Seat at row')
            ? error.message
            : 'Failed to reserve seats. Please try again.';
        return NextResponse.json({ error: userMessage }, { status: 409 });
    }
}
