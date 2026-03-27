import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis, lockKey } from '@/lib/redis';

export async function POST(_request: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;

        const order = await prisma.order.findUnique({
            where: { id },
            select: { status: true, seatIds: true },
        });

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        // Only cancel if still PENDING — if webhook already confirmed it, do nothing
        if (order.status !== 'PENDING') {
            return NextResponse.json({ success: true, skipped: true });
        }

        const seatIds = (order.seatIds as string[]) ?? [];

        // Release seat locks
        if (seatIds.length > 0) {
            if (redis) {
                const pipeline = redis.pipeline();
                seatIds.forEach(sid => pipeline.del(lockKey(sid)));
                await pipeline.exec();
            }
            await prisma.seat.updateMany({
                where: { id: { in: seatIds } },
                data: { status: 'AVAILABLE', lockToken: null },
            });
        }

        await prisma.order.update({
            where: { id },
            data: { status: 'CANCELLED' },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
