import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'
import { redis, lockKey } from '@/lib/redis'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get('eventId');

    if (!eventId) {
        return NextResponse.json({ error: 'Event ID is required' }, { status: 400 });
    }

    try {
        // --- 1. Aggressive Orphaned Lock Sweeper ---
        // Find ALL currently locked seats for this event to check if they are orphaned
        if (redis) {
            const lockedSeats = await prisma.seat.findMany({
                where: { eventId, status: 'LOCKED' },
                select: { id: true }
            })
            
            if (lockedSeats.length > 0) {
                const keys = lockedSeats.map(s => lockKey(s.id))
                // mget is incredibly fast and returns an array of values in exact order
                const lockValues = await redis.mget(...keys)
                
                // If a lock value is null, the Redis TTL has strictly expired and the seat is stranded
                const expiredIds = lockedSeats.filter((_, i) => lockValues[i] === null).map(s => s.id)
                
                if (expiredIds.length > 0) {
                    await prisma.seat.updateMany({
                        where: { id: { in: expiredIds } },
                        data: { status: 'AVAILABLE', lockToken: null }
                    })
                    console.info(`[seats API] Sweeper recovered ${expiredIds.length} orphaned seats.`)
                }
            }
        }

        // --- 2. Fetch Fresh Seats ---
        const seats = await prisma.seat.findMany({
            where: { eventId: eventId },
            orderBy: [
                { row: 'asc' },
                { col: 'asc' }
            ]
        });

        return NextResponse.json(seats);
    } catch (error) {
        console.error('Error fetching seats:', error);
        return NextResponse.json({ error: 'Failed to fetch seats' }, { status: 500 });
    }
}
