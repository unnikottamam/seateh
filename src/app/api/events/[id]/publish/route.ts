import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { mailer } from '@/lib/mailer';

/** Returns true if the event has at least one paid ticket/seat price */
function requiresGateway(event: any): boolean {
    if (event.isFree) return false;

    if (event.eventType === 'TICKET_ONLY') {
        const config = event.ticketTypes as any;
        const tts: any[] = config?.ticketTypes || [];
        if (!tts.length) return false;
        return tts.some((tt: any) => {
            if ((tt.basePrice ?? 0) > 0) return true;
            return Object.values(tt.prices || {}).some((p: any) => Number(p) > 0);
        });
    }

    if (event.eventType === 'SEAT_SELECTION') {
        const sections: any[] = (event.location as any)?.sections || [];
        return sections.some((s: any) => Number(s.price) > 0);
    }

    return false;
}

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
                organization: { select: { name: true, email: true, slug: true } },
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

        // ── Gateway validation for paid events ───────────────────────────────
        const needsGateway = requiresGateway(event);
        let resolvedGatewayId: string | null = paymentGatewayId ?? null;
        if (needsGateway) {
            if (resolvedGatewayId) {
                // Explicit gateway provided — verify it belongs to this org
                const gateway = await prisma.paymentGateway.findFirst({
                    where: { id: resolvedGatewayId, organizationId: event.organizationId ?? undefined },
                });
                if (!gateway) {
                    return NextResponse.json({ error: 'Invalid or unauthorized payment gateway.' }, { status: 400 });
                }
            } else {
                // No gateway specified — fall back to org default
                const defaultGateway = await prisma.paymentGateway.findFirst({
                    where: { organizationId: event.organizationId ?? undefined, isDefault: true },
                });
                if (!defaultGateway) {
                    return NextResponse.json({ error: 'A payment gateway is required for paid events. Please add a Stripe account in your profile settings.' }, { status: 400 });
                }
                resolvedGatewayId = defaultGateway.id;
            }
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
                    ...(resolvedGatewayId ? { paymentGatewayId: resolvedGatewayId } : {}),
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
                ...(resolvedGatewayId !== undefined ? { paymentGatewayId: resolvedGatewayId || null } : {}),
            },
        });

        // Notify the organization that their event is now live
        try {
            const orgEmail = event.organization?.email;
            if (orgEmail) {
                const appUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
                const orgSlug = event.organization?.slug;
                await mailer.sendEventPublished(orgEmail, {
                    eventName: event.name,
                    organizationName: event.organization?.name || 'Your Organization',
                    eventDate: event.startDate
                        ? new Intl.DateTimeFormat('en-US', {
                            weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
                            timeZone: event.timezone || 'America/Vancouver',
                        }).format(new Date(event.startDate))
                        : undefined,
                    venueName: event.location?.name,
                    eventUrl: orgSlug && event.slug
                        ? `${appUrl}/events/${orgSlug}/${event.slug}`
                        : `${appUrl}/admin/events`,
                    manageUrl: `${appUrl}/admin/events`,
                });
            }
        } catch (emailErr) {
            console.error('Failed to notify organization of event publish:', emailErr);
        }

        return NextResponse.json(updated);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
