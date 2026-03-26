import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { mailer } from '@/lib/mailer';

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        const role = (session?.user as any)?.role;
        if (!session || role !== 'ORGANIZATION') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = params;
        const body = await request.json();
        const { cancellationReason, cancellationContactEmail, cancellationContactPhone } = body;

        if (!cancellationReason?.trim()) {
            return NextResponse.json({ error: 'Cancellation reason is required' }, { status: 400 });
        }
        if (!cancellationContactEmail?.trim()) {
            return NextResponse.json({ error: 'Contact email is required' }, { status: 400 });
        }

        const event = await prisma.event.findUnique({
            where: { id, deletedAt: null },
            select: {
                organizationId: true,
                status: true,
                name: true,
                startDate: true,
                location: { select: { name: true } },
                organization: { select: { name: true } },
            },
        });

        if (!event) {
            return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        }
        if (event.organizationId !== session.user.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (event.status !== 'PUBLISHED') {
            return NextResponse.json({ error: 'Only published events can have a cancellation request' }, { status: 400 });
        }

        // Lock the event and store all cancellation details
        await prisma.event.update({
            where: { id },
            data: {
                status: 'CANCELLATION_REQUESTED',
                cancellationReason: cancellationReason.trim(),
                cancellationContactEmail: cancellationContactEmail.trim(),
                cancellationContactPhone: cancellationContactPhone?.trim() || null,
                updatedBy: session.user.id,
            } as any,
        });

        // Email all SUPER_ADMINs — fire and forget
        const superAdmins = await prisma.user.findMany({
            where: { role: 'SUPER_ADMIN' },
            select: { email: true },
        });
        const adminEmails = superAdmins.map(u => u.email);

        if (adminEmails.length > 0) {
            const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
            mailer.sendEventCancellationRequest(adminEmails, {
                eventName: event.name,
                organizationName: event.organization?.name || 'Unknown Organization',
                eventDate: event.startDate?.toISOString(),
                venueName: event.location?.name,
                cancellationReason: cancellationReason.trim(),
                adminUrl: `${appUrl}/admin/events`,
            }).catch(err => console.error('[request-cancel] email error:', err));
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Error requesting event cancellation:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
