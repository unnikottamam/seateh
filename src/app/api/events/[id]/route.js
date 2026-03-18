import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(request, { params }) {
    try {
        const { id } = params;

        const event = await prisma.event.findUnique({
            where: { id },
            include: {
                location: true,
                organization: {
                    select: { slug: true }
                }
            }
        });

        if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

        return NextResponse.json({
            ...event,
            sections: event.location?.sections || [],
            locationName: event.location?.name,
            organizationSlug: event.organization?.slug || null,
            location: undefined,
            organization: undefined,
        });
    } catch (error) {
        console.error('Error fetching event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        const body = await request.json();

        if (body.slug) {
            const existingEvent = await prisma.event.findUnique({
                where: { slug: body.slug }
            });

            if (existingEvent && existingEvent.id !== id) {
                return NextResponse.json({ error: 'An event with this URL slug already exists' }, { status: 400 });
            }
        }

        // Update event
        const updatedEvent = await prisma.event.update({
            where: { id },
            data: {
                name: body.name,
                slug: body.slug,
                date: body.date ? new Date(body.date) : undefined,
                locationId: body.locationId,
                updatedBy: session.user.id,
            }
        });

        return NextResponse.json(updatedEvent);
    } catch (error) {
        console.error('Error updating event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        await prisma.event.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
