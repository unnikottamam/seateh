import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const { id } = params;

        const event = await prisma.event.findUnique({
            where: { id, deletedAt: null },
            include: {
                location: true,
                organization: {
                    select: {
                        slug: true,
                        paymentGateways: {
                            where: { isDefault: true },
                            select: { id: true },
                            take: 1,
                        },
                    },
                },
                paymentGateway: { select: { id: true } },
            },
        });

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

        const hasGateway = event.isFree
            ? true // free events don't need a gateway
            : !!(event.paymentGateway ?? event.organization?.paymentGateways?.[0]);

        const typedEvent = event as any;

        // Resolve effective tax rate for this event
        let taxRatePercent = 0;
        if (typedEvent.taxProvinceCode && typedEvent.taxPaidBy === 'ATTENDEE') {
            try {
                const taxRow = await import('@/lib/prisma').then(({ default: db }) =>
                    db.$queryRaw<{ total_rate: number }[]>`
                        SELECT total_rate FROM tax_rates WHERE province_code = ${typedEvent.taxProvinceCode} LIMIT 1
                    `
                );
                taxRatePercent = taxRow[0]?.total_rate ?? 0;
            } catch { /* ignore — treat as 0 */ }
        }

        return NextResponse.json({
            ...event,
            sections: (event.location?.sections as any) || [],
            ticketCategories: (event.location?.ticketCategories as any) || [],
            locationName: event.location?.name,
            organizationSlug: event.organization?.slug || null,
            isFree: event.isFree,
            hasGateway,
            eventType: typedEvent.eventType || 'SEAT_SELECTION',
            ticketTypes: typedEvent.ticketTypes || null,
            ordersClosed: typedEvent.ordersClosed ?? false,
            ordersCloseAt: typedEvent.ordersCloseAt ?? null,
            feePaidBy: typedEvent.feePaidBy ?? 'ATTENDEE',
            taxPaidBy: typedEvent.taxPaidBy ?? 'ATTENDEE',
            taxProvinceCode: typedEvent.taxProvinceCode ?? null,
            taxRatePercent,
            location: undefined,
            organization: undefined,
            paymentGateway: undefined,
        });
    } catch (error: any) {
        console.error('Error fetching event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(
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

        // Fetch existing event for validation
        const existing = await prisma.event.findUnique({
            where: { id },
            select: {
                organizationId: true,
                startDate: true,
                endDate: true,
                timezone: true,
                _count: { select: { orders: { where: { status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } } } } }
            }
        });

        if (!existing) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

        // If organization, ensure it's their event
        if ((session?.user as any)?.role === 'ORGANIZATION') {
            if (existing.organizationId !== session.user.id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
            }
        }

        const dateChanged = (body.startDate && new Date(body.startDate).getTime() !== new Date(existing.startDate).getTime()) ||
                          (body.endDate && new Date(body.endDate).getTime() !== new Date(existing.endDate).getTime());

        if (dateChanged) {
            // ── 1. 7-Day Lockdown Check ──────────────────────────────────────
            // Check if the current event is starting within 7 days.
            // We use the event's timezone to determine "today".
            const now = new Date();
            const startLimit = new Date(existing.startDate);
            startLimit.setDate(startLimit.getDate() - 7);

            if (now > startLimit) {
                return NextResponse.json({
                    error: 'Cannot change event dates/times within 7 days of the event start.'
                }, { status: 400 });
            }
        }

        if (body.slug) {
            const existingEvent = await prisma.event.findUnique({
                where: { slug: body.slug }
            });

            if (existingEvent && existingEvent.id !== id) {
                return NextResponse.json({ error: 'An event with this URL slug already exists' }, { status: 400 });
            }
        }

        // Validate price floors for TICKET_ONLY events: prevent reducing prices below what customers paid
        if (body.ticketTypes) {
            const incomingTypes: any[] = body.ticketTypes?.ticketTypes || [];
            if (incomingTypes.length > 0) {
                const orders = await prisma.order.findMany({
                    where: { eventId: id, status: { in: ['PENDING', 'CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
                    select: { ticketSelections: true },
                });
                for (const order of orders) {
                    const sels = order.ticketSelections as any[];
                    if (!Array.isArray(sels)) continue;
                    for (const sel of sels) {
                        if (!sel.name) continue;
                        const incoming = incomingTypes.find((t: any) => t.name === sel.name);
                        if (!incoming) continue;
                        const soldPrice = sel.price ?? 0;
                        if (sel.subType) {
                            const newCatPrice = incoming.prices?.[sel.subType] ?? 0;
                            if (newCatPrice < soldPrice) {
                                return NextResponse.json({
                                    error: `Cannot reduce "${sel.name} — ${sel.subType}" price below $${soldPrice} (customers have already paid this amount).`
                                }, { status: 400 });
                            }
                        } else {
                            const newBasePrice = incoming.basePrice ?? 0;
                            if (newBasePrice < soldPrice) {
                                return NextResponse.json({
                                    error: `Cannot reduce "${sel.name}" price below $${soldPrice} (customers have already paid this amount).`
                                }, { status: 400 });
                            }
                        }
                    }
                }
            }
        }

        // Update event
        const updatedEvent = await prisma.event.update({
            where: { id },
            data: {
                name: body.name,
                slug: body.slug,
                startDate: body.startDate ? new Date(body.startDate) : undefined,
                endDate: body.endDate ? new Date(body.endDate) : undefined,
                timezone: body.timezone,
                locationId: body.locationId,
                image: body.image,
                description: body.description,
                refundable: body.refundable !== undefined ? !!body.refundable : undefined,
                youtubeVideoUrl: body.youtubeVideoUrl,
                faqItems: body.faqItems !== undefined ? body.faqItems : undefined,
                ticketTypes: body.ticketTypes !== undefined ? body.ticketTypes : undefined,
                isFree: body.isFree !== undefined ? !!body.isFree : undefined,
                feePaidBy: body.feePaidBy !== undefined ? body.feePaidBy : undefined,
                taxPaidBy: body.taxPaidBy !== undefined ? body.taxPaidBy : undefined,
                taxProvinceCode: body.taxProvinceCode !== undefined ? (body.taxProvinceCode || null) : undefined,
                paymentGatewayId: body.paymentGatewayId !== undefined ? body.paymentGatewayId : undefined,
                // ordersCloseAt is stored as UTC; the client sends an ISO string already converted from event tz
                ordersCloseAt: body.ordersCloseAt ? new Date(body.ordersCloseAt) : undefined,
                updatedBy: session.user.id,
            } as any
        });

        // ── 2. Trigger Bulk Email if dates changed and orders exist ──────────
        if (dateChanged && existing._count.orders > 0) {
            try {
                const { mailer } = await import('@/lib/mailer');
                // Fires asynchronously — we don't await the entire bulk send to avoid timing out the PUT
                mailer.sendEventTimeChangedBulk({
                    eventId: id,
                    oldStart: existing.startDate.toISOString(),
                    oldEnd: existing.endDate.toISOString(),
                    newStart: updatedEvent.startDate.toISOString(),
                    newEnd: updatedEvent.endDate.toISOString(),
                    timezone: updatedEvent.timezone,
                    eventName: updatedEvent.name
                }).catch((err: any) => console.error('[sendEventTimeChangedBulk] async error:', err));
            } catch (err) {
                console.error('Failed to trigger bulk email:', err);
            }
        }

        return NextResponse.json(updatedEvent);
    } catch (error: any) {
        console.error('Error updating event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        const role = (session?.user as any)?.role;
        if (!session || role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        const event = await prisma.event.findUnique({
            where: { id, deletedAt: null },
            select: {
                status: true,
                _count: { select: { orders: true } },
            },
        });
        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

        // Block delete if there are any orders — must cancel instead
        if (event._count.orders > 0) {
            return NextResponse.json(
                { error: `Cannot delete — this event has ${event._count.orders} order(s). Cancel the event instead.` },
                { status: 400 }
            );
        }

        // Soft delete
        await prisma.event.update({
            where: { id },
            data: { deletedAt: new Date(), updatedBy: session.user.id },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Error deleting event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
