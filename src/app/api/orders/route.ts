import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(req: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const eventId = searchParams.get('eventId');
        const countOnly = searchParams.get('count') === '1';

        const where: any = {};
        if ((session?.user as any)?.role === 'ORGANIZATION') {
            where.event = { organizationId: (session.user as any).id };
        }
        if (eventId) {
            where.eventId = eventId;
        }

        // Lightweight count-only mode (used by cancel dialog)
        if (countOnly) {
            const count = await prisma.order.count({ where });
            return NextResponse.json({ count });
        }

        const data = await prisma.order.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: {
                event: {
                    select: { name: true }
                }
            }
        });

        // Collect all seat IDs to fetch in a single query
        const allSeatIds = data.flatMap(o => o.seatIds || []);

        // Fetch seat details (row, col, price, type, level)
        const seatsData = await prisma.seat.findMany({
            where: { id: { in: allSeatIds } },
            select: { id: true, row: true, col: true, rowLabel: true, colLabel: true, type: true, price: true, level: true }
        });

        // Map seats by ID for O(1) parsing
        const seatMap = new Map(seatsData.map(s => [s.id, s]));

        const enriched = data.map(o => ({
            ...o,
            eventName: (o.event as any)?.name || 'Unknown',
            event: undefined,
            seats: (o.seatIds || []).map(id => seatMap.get(id)).filter(Boolean)
        }));

        return NextResponse.json(enriched);
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
    }
}
