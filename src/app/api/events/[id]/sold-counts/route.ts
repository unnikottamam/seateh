import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;

        const orders = await prisma.order.findMany({
            where: {
                eventId: id,
                status: { in: ['PENDING', 'CONFIRMED', 'PAID', 'MANUAL_RESERVED'] },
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
