import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis, lockKey } from '@/lib/redis';

interface UnlockRequest {
    lockToken: string
}

export async function POST(request: Request) {
    try {
        const body: UnlockRequest = await request.json();
        const { lockToken } = body;

        if (!lockToken) {
            return NextResponse.json({ error: 'Lock token required' }, { status: 400 });
        }

        // 1. Find all seats with this lock token
        const seats = await prisma.seat.findMany({
            where: {
                lockToken: lockToken,
                status: 'LOCKED'
            },
            select: { id: true }
        });

        if (!seats.length) return NextResponse.json({ success: true }); // Nothing to unlock

        const seatIds = seats.map(s => s.id);

        // 2. Delete Redis lock keys
        if (redis) {
            const redisPipeline = redis.pipeline();
            seatIds.forEach(id => redisPipeline.del(lockKey(id)));
            await redisPipeline.exec();
        }

        // 3. Update Database
        await prisma.seat.updateMany({
            where: { id: { in: seatIds } },
            data: { status: 'AVAILABLE', lockToken: null }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Unlock API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
