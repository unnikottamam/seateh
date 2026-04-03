import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { type Seat } from '@/components/admin/SeatingBuilder';
import { rowToLabel } from '@/lib/utils';

export async function GET() {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const where: any = { deletedAt: null };
        if ((session?.user as any)?.role === 'ORGANIZATION') {
            where.organizationId = session.user.id;
        }

        const events = await prisma.event.findMany({
            where,
            include: {
                location: true,
                organization: {
                    select: { slug: true }
                },
                _count: { select: { orders: true } },
            },
            orderBy: {
                startDate: 'asc',
            }
        });

        const enriched = events.map(e => ({
            ...e,
            locationName: e.location?.name,
            locationStatus: (e.location as any)?.status || 'DRAFT',
            organizationSlug: e.organization?.slug || null,
            orderCount: e._count.orders,
            location: undefined,
            organization: undefined,
            _count: undefined,
        }));
        return NextResponse.json(enriched);
    } catch (error) {
        console.error('Error fetching events:', error);
        return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
    }
}

interface CreateEventRequest {
    eventType?: string
    name: string
    slug: string
    startDate: string
    endDate: string
    timezone: string
    image?: string
    description?: string
    refundable?: boolean
    faqItems?: { question: string; answer: string }[]
    ticketTypes?: { name: string; price: number; maxTickets: number; description?: string }[]
    locationId: string
    organizationId?: string
    isFree?: boolean
    paymentGatewayId?: string
    ordersCloseAt?: string
    feePaidBy?: string
    taxPaidBy?: string
    taxProvinceCode?: string | null
}

export async function POST(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body: CreateEventRequest = await request.json();
        const { eventType = 'SEAT_SELECTION', name, slug, startDate, endDate, timezone, image, description, refundable, faqItems, ticketTypes, locationId, organizationId, isFree, paymentGatewayId, ordersCloseAt, feePaidBy, taxPaidBy, taxProvinceCode } = body;

        if (!name || !slug || !startDate || !endDate || !timezone || !locationId) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        if (eventType === 'TICKET_ONLY' && (!ticketTypes || ticketTypes.length === 0)) {
            return NextResponse.json({ error: 'At least one ticket type is required for Tickets Only events' }, { status: 400 });
        }

        const resolvedOrgId = (session?.user as any)?.role === 'ORGANIZATION'
            ? session.user.id
            : (organizationId || null);

        if (!resolvedOrgId && ['ADMIN', 'SUPER_ADMIN'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Organization is required' }, { status: 400 });
        }

        // Check if slug is unique
        const existingEvent = await prisma.event.findUnique({
            where: { slug }
        });

        if (existingEvent) {
            return NextResponse.json({ error: 'An event with this URL slug already exists' }, { status: 400 });
        }

        // 1. Fetch location to get seating map
        const location = await prisma.location.findUnique({
            where: { id: locationId }
        });

        if (!location) {
            return NextResponse.json({ error: 'Location not found' }, { status: 404 });
        }

        // 2. Compute ordersCloseAt default (24h before start date) if missing
        let computedOrdersCloseAt: Date;
        if (ordersCloseAt) {
            computedOrdersCloseAt = new Date(ordersCloseAt);
        } else {
            computedOrdersCloseAt = new Date(startDate);
            computedOrdersCloseAt.setHours(computedOrdersCloseAt.getHours() - 24);
        }

        // 3. Create Event (and Seats if SEAT_SELECTION) in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const newEvent = await tx.event.create({
                data: {
                    eventType,
                    name,
                    slug,
                    startDate: new Date(startDate),
                    endDate: new Date(endDate),
                    timezone,
                    image,
                    description,
                    refundable: !!refundable,
                    faqItems: faqItems ?? undefined,
                    ticketTypes: eventType === 'TICKET_ONLY' ? (ticketTypes ?? undefined) : undefined,
                    isFree: !!isFree,
                    feePaidBy: feePaidBy || 'ATTENDEE',
                    taxPaidBy: taxPaidBy || 'ATTENDEE',
                    taxProvinceCode: taxProvinceCode || null,
                    paymentGatewayId: paymentGatewayId || null,
                    ordersCloseAt: computedOrdersCloseAt,
                    locationId,
                    organizationId: resolvedOrgId,
                    createdBy: session.user.id,
                    updatedBy: session.user.id,
                }
            });

            // 3. Generate seats from location.seatingMap only for SEAT_SELECTION events
            if (eventType !== 'TICKET_ONLY') {
                const seatingMap = (location.seatingMap as any as Seat[]) || [];
                const sections = (location.sections as any as { name: string, price: number }[]) || [];

                const levelsInMap = Array.from(new Set(seatingMap.map(s => s.level || 'Main Floor')));
                const levelRowMaps: Record<string, number[]> = {};

                levelsInMap.forEach(level => {
                    levelRowMaps[level] = Array.from(new Set(
                        seatingMap
                            .filter(s => (s.level || 'Main Floor') === level && s.status === 'ACTIVE')
                            .map(s => s.row)
                    )).sort((a, b) => a - b);
                });

                const seatsData = seatingMap
                    .filter(t => t.status === 'ACTIVE')
                    .map(t => {
                        const level = t.level || 'Main Floor';
                        const section = sections.find(s => s.name === t.type) || { price: 50 };

                        const validRowsForLevel = levelRowMaps[level] || [];
                        const rowIndex = validRowsForLevel.indexOf(t.row);
                        const rowLabel = rowIndex >= 0 ? rowToLabel(rowIndex + 1) : rowToLabel(t.row);

                        return {
                            id: `${newEvent.id}-${level}-${t.row}-${t.col}`,
                            eventId: newEvent.id,
                            row: t.row,
                            col: t.col,
                            rowLabel,
                            colLabel: t.col.toString(),
                            level,
                            type: t.type || 'REGULAR',
                            price: section.price,
                            status: 'AVAILABLE' as const,
                            createdBy: session.user.id,
                            updatedBy: session.user.id,
                        }
                    });

                if (seatsData.length > 0) {
                    await tx.seat.createMany({ data: seatsData as any });
                }
            }

            return newEvent;
        });

        return NextResponse.json(result);
    } catch (error: any) {
        console.error('Error creating event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
