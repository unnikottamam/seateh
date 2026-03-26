import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = params;

        const orders = await prisma.order.findMany({
            where: {
                eventId: id,
                status: { in: ['PENDING', 'CONFIRMED', 'PAID', 'MANUAL_RESERVED'] },
            },
            select: { ticketSelections: true },
        });

        // lockedTicketTypes: typeName → { minBasePrice, minCatPrices: { catLabel → minPrice } }
        const lockedTicketTypes: Record<string, { minBasePrice: number; minCatPrices: Record<string, number> }> = {};
        const categoryLabelSet = new Set<string>();

        for (const order of orders) {
            const sels = order.ticketSelections as any[];
            if (!Array.isArray(sels)) continue;
            for (const sel of sels) {
                if (!sel.name) continue;
                if (!lockedTicketTypes[sel.name]) {
                    lockedTicketTypes[sel.name] = { minBasePrice: Infinity, minCatPrices: {} };
                }
                const entry = lockedTicketTypes[sel.name];
                if (sel.subType) {
                    categoryLabelSet.add(sel.subType);
                    const price = sel.price ?? 0;
                    entry.minCatPrices[sel.subType] = entry.minCatPrices[sel.subType] !== undefined
                        ? Math.min(entry.minCatPrices[sel.subType], price)
                        : price;
                } else {
                    entry.minBasePrice = Math.min(entry.minBasePrice, sel.price ?? 0);
                }
            }
        }

        // Replace Infinity (type had only category-based orders, no base-price orders)
        for (const entry of Object.values(lockedTicketTypes)) {
            if (entry.minBasePrice === Infinity) entry.minBasePrice = 0;
        }

        return NextResponse.json({
            lockedTicketTypes,
            lockedCategories: Array.from(categoryLabelSet),
        });
    } catch (error: any) {
        console.error('Error fetching event constraints:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
