import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { mailer } from '@/lib/mailer';

export async function POST(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if ((session?.user as any)?.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));
        const { cancellationReason, cancellationContactEmail, cancellationContactPhone } =
            body as { cancellationReason?: string; cancellationContactEmail?: string; cancellationContactPhone?: string };

        if (!cancellationReason?.trim()) {
            return NextResponse.json({ error: 'A cancellation reason is required.' }, { status: 400 });
        }
        if (!cancellationContactEmail?.trim()) {
            return NextResponse.json({ error: 'A contact email is required for refund enquiries.' }, { status: 400 });
        }

        const event = await prisma.event.findUnique({
            where: { id: params.id },
            include: {
                location: { select: { name: true } },
                orders: { select: { email: true, firstName: true, lastName: true } },
            },
        });
        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        if (event.status === 'CANCELLED') {
            return NextResponse.json({ error: 'Event is already cancelled.' }, { status: 400 });
        }

        // Mark event as cancelled
        const updated = await prisma.event.update({
            where: { id: params.id },
            data: {
                status: 'CANCELLED',
                cancellationReason: cancellationReason.trim(),
                cancellationContactEmail: cancellationContactEmail.trim(),
                cancellationContactPhone: cancellationContactPhone?.trim() || null,
                cancelledAt: new Date(),
                updatedBy: session!.user.id,
            },
        });

        // Send cancellation emails to all unique customer emails
        const recipientMap = new Map<string, string>();
        for (const o of event.orders) {
            if (o.email && !recipientMap.has(o.email)) {
                recipientMap.set(o.email, `${o.firstName} ${o.lastName}`.trim());
            }
        }
        const recipients = Array.from(recipientMap.entries()).map(([email, name]) => ({ email, name }));

        if (recipients.length > 0) {
            const eventDate = event.startDate
                ? new Intl.DateTimeFormat('en-US', {
                    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
                    timeZone: event.timezone || 'America/Vancouver',
                }).format(new Date(event.startDate))
                : undefined;

            // Fire-and-forget — do not await so the API responds immediately
            mailer.sendEventCancellationBulk(recipients, {
                eventId: event.id,
                eventName: event.name,
                eventDate,
                venueName: event.location?.name,
                cancellationReason: cancellationReason.trim(),
                contactEmail: cancellationContactEmail.trim(),
                contactPhone: cancellationContactPhone?.trim(),
            }).catch(err => console.error('Bulk cancellation email error:', err));
        }

        return NextResponse.json({ ...updated, notifiedCount: recipients.length });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
