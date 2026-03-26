import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function POST(
    _req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if ((session?.user as any)?.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const event = await prisma.event.findUnique({
            where: { id: params.id },
            include: { _count: { select: { orders: true } } },
        });
        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        if (event.status !== 'PUBLISHED') {
            return NextResponse.json({ error: 'Only published events can be reverted.' }, { status: 400 });
        }
        if (event._count.orders > 0) {
            return NextResponse.json(
                { error: `Cannot revert — this event has ${event._count.orders} order(s) associated with it.` },
                { status: 400 }
            );
        }

        const updated = await prisma.event.update({
            where: { id: params.id },
            data: { status: 'PENDING_REVIEW', updatedBy: session!.user.id },
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
