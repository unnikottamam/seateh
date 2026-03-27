import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Only count PENDING orders created within this window.
// Prevents abandoned checkout sessions from permanently blocking capacity.
// Matches Stripe's checkout session timeout (~30 min), so 15 min is a safe cutoff.
const PENDING_TTL_MS = 15 * 60 * 1000;

export async function GET(_req: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;

        const orders = await prisma.order.findMany({
            where: {
                eventId: id,
                OR: [
                    { status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
                    {
                        status: 'PENDING',
                        createdAt: { gte: new Date(Date.now() - PENDING_TTL_MS) },
                    },
                ],
            },
            select: { ticketSelections: true } as any,
        }) as any[];

        const soldCounts: Record<string, number> = {};
        orders.forEach((order: any) => {
            const sels = order.ticketSelections as { name: string; quantity: number }[] | null;
            sels?.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity;
            });
        });

        return NextResponse.json(soldCounts);
    } catch (error) {
        console.error(error);
        return NextResponse.json({}, { status: 500 });
    }
}
