import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { mailer } from '@/lib/mailer';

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
        const role = (session.user as any).role;
        const body = request.headers.get('content-type')?.includes('application/json')
            ? await request.json().catch(() => ({}))
            : {};
        const { paymentGatewayId } = body as { paymentGatewayId?: string | null };

        const event = await prisma.event.findUnique({
            where: { id },
            include: {
                location: true,
                organization: { select: { name: true } },
            },
        });
        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

        // ORGANIZATION can only act on their own events
        if (role === 'ORGANIZATION' && event.organizationId !== session.user.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        if (event.status === 'PUBLISHED') {
            return NextResponse.json({ error: 'This event is already live and cannot be unpublished.' }, { status: 400 });
        }

        // ── ORGANIZATION: submit for admin review ────────────────────────────
        if (role === 'ORGANIZATION') {
            if (event.status === 'PENDING_REVIEW') {
                return NextResponse.json({ error: 'This event has already been submitted for review.' }, { status: 400 });
            }

            // Location must be published before submitting for review
            if (event.location && (event.location as any).status !== 'PUBLISHED') {
                return NextResponse.json({ error: 'The venue must be published before submitting this event for review.' }, { status: 400 });
            }

            const updated = await prisma.event.update({
                where: { id },
                data: {
                    status: 'PENDING_REVIEW',
                    updatedBy: session.user.id,
                    ...(paymentGatewayId ? { paymentGatewayId } : {}),
                },
            });

            // Notify all super admins by email
            try {
                const superAdmins = await prisma.user.findMany({
                    where: { role: 'SUPER_ADMIN' },
                    select: { email: true },
                });
                if (superAdmins.length > 0) {
                    const appUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
                    await mailer.sendEventPendingReview(
                        superAdmins.map(u => u.email),
                        {
                            eventName: event.name,
                            organizationName: event.organization?.name || 'Unknown Organization',
                            eventDate: event.startDate
                                ? new Intl.DateTimeFormat('en-US', {
                                    month: 'long', day: 'numeric', year: 'numeric',
                                    timeZone: event.timezone || 'America/Vancouver',
                                }).format(new Date(event.startDate))
                                : undefined,
                            adminUrl: `${appUrl}/admin/events`,
                        }
                    );
                }
            } catch (emailErr) {
                // Email failure should not block the status update
                console.error('Failed to notify super admins:', emailErr);
            }

            return NextResponse.json(updated);
        }

        // ── ADMIN / SUPER_ADMIN: approve and publish ─────────────────────────
        const updated = await prisma.event.update({
            where: { id },
            data: {
                status: 'PUBLISHED',
                updatedBy: session.user.id,
                ...(paymentGatewayId !== undefined ? { paymentGatewayId: paymentGatewayId || null } : {}),
            },
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
