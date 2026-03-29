import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = params;
        const body = await request.json();
        const { closed } = body; // boolean

        // If org user, ensure they own the event
        if ((session?.user as any)?.role === 'ORGANIZATION') {
            const existing = await prisma.event.findUnique({ where: { id }, select: { organizationId: true } });
            if (!existing || existing.organizationId !== session.user.id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
            }
        }

        const updatedEvent = await prisma.event.update({
            where: { id },
            data: {
                ordersClosed: !!closed,
                updatedBy: session.user.id,
            } as any,
        });

        return NextResponse.json({ success: true, ordersClosed: (updatedEvent as any).ordersClosed });
    } catch (error: any) {
        console.error('Error toggling orders closed:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
