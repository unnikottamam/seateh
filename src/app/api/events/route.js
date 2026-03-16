import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const where = {};
        if (session.user.role === 'ORGANIZATION') {
            where.organizationId = session.user.id;
        }

        const events = await prisma.event.findMany({
            where,
            include: {
                location: true,
            },
            orderBy: {
                date: 'asc',
            }
        });

        // Manually fetch organization slugs to avoid schema-level relations if not desired
        const orgIds = [...new Set(events.map(e => e.organizationId).filter(Boolean))];
        const organizations = await prisma.user.findMany({
            where: { id: { in: orgIds } },
            select: { id: true, slug: true }
        });

        const orgMap = Object.fromEntries(organizations.map(o => [o.id, o.slug]));

        const enriched = events.map(e => ({
            ...e,
            locationName: e.location?.name,
            organizationSlug: orgMap[e.organizationId] || null,
            location: undefined,
        }));
        return NextResponse.json(enriched);
    } catch (error) {
        console.error('Error fetching events:', error);
        return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
    }
}

export async function POST(request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { name, slug, date, locationId, organizationId } = body;

        if (!name || !slug || !date || !locationId) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // For ORGANIZATION users, always use their own ID. For admins, use the provided value.
        const resolvedOrgId = session.user.role === 'ORGANIZATION'
            ? session.user.id
            : (organizationId || null);

        if (!resolvedOrgId && ['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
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

        // 2. Create Event and Seats in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const newEvent = await tx.event.create({
                data: {
                    name,
                    slug,
                    date: new Date(date),
                    locationId,
                    organizationId: resolvedOrgId,
                    createdBy: session.user.id,
                    updatedBy: session.user.id,
                }
            });

            // 3. Generate seats from location.seatingMap
            // Prisma returns properties in camelCase as defined in schema
            const seatingMap = location.seatingMap || [];
            const sections = location.sections || [];

            const seatsData = seatingMap
                .filter(t => t.status === 'ACTIVE')
                .map(t => {
                    const section = sections.find(s => s.name === t.type) || { price: 50 };
                    return {
                        id: `${newEvent.id}-${t.level}-${t.row}-${t.col}`,
                        eventId: newEvent.id,
                        row: t.row,
                        col: t.col,
                        level: t.level || 'Main Floor',
                        type: t.type || 'REGULAR',
                        price: section.price,
                        status: 'AVAILABLE',
                        createdBy: session.user.id,
                        updatedBy: session.user.id,
                    }
                });

            if (seatsData.length > 0) {
                await tx.seat.createMany({
                    data: seatsData
                });
            }

            return newEvent;
        });

        return NextResponse.json(result);
    } catch (error) {
        console.error('Error creating event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
