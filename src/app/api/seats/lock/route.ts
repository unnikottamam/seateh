import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis, lockKey, LOCK_TTL_SECONDS } from '@/lib/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Allow 5 locking attempts per 10 seconds per IP
const ratelimit = redis ? new Ratelimit({
    redis: redis,
    limiter: Ratelimit.slidingWindow(5, "10 s"),
}) : null;

interface LockRequest {
    seatIds: string[]
    lockToken?: string
}

export async function POST(request: Request) {
    try {
        // 1. Rate Limit Check (Anti-Bot)
        if (ratelimit) {
            const ip = request.headers.get("x-forwarded-for") ?? "127.0.0.1";
            const { success } = await ratelimit.limit(`lock_ratelimit_${ip}`);
            if (!success) {
                return NextResponse.json(
                    { error: 'Too many requests. Please wait a moment before trying again.' },
                    { status: 429 }
                );
            }
        }

        const body: LockRequest = await request.json();
        const { seatIds, lockToken: existingToken } = body;

        if (!seatIds || !Array.isArray(seatIds) || seatIds.length === 0) {
            return NextResponse.json({ error: 'Invalid seat selection' }, { status: 400 });
        }

        // 1. Fetch current seat state
        const seats = await prisma.seat.findMany({
            where: { id: { in: seatIds } }
        });

        const lockToken = existingToken || Math.random().toString(36).substring(2, 15);

        // 2. Atomic check: all must be AVAILABLE or already locked by this token
        const conflict = seats.find(
            s => s.status !== 'AVAILABLE' && s.lockToken !== lockToken
        );
        if (conflict) {
            return NextResponse.json({ error: 'Some seats are no longer available' }, { status: 409 });
        }

        // 3. Write Redis lock keys (atomic TTL-based reservation)
        if (redis) {
            const redisPipeline = redis.pipeline();
            seatIds.forEach(id => {
                redisPipeline.set(lockKey(id), lockToken, { ex: LOCK_TTL_SECONDS });
            });
            await redisPipeline.exec();
        }

        // 4. Update Database
        await prisma.seat.updateMany({
            where: { id: { in: seatIds } },
            data: {
                status: 'LOCKED',
                lockToken: lockToken,
            }
        });

        // 5. Fetch updated seats to return
        const updatedSeats = await prisma.seat.findMany({
            where: { id: { in: seatIds } }
        });

        const expiresAt = Date.now() + LOCK_TTL_SECONDS * 1000;

        return NextResponse.json({
            success: true,
            lockToken,
            expiresAt,
            updatedSeats,
        });
    } catch (error) {
        console.error('Lock API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
