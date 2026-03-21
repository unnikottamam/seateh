import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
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
            sections: (event.location?.sections as any) || [],
            locationName: event.location?.name,
            organizationSlug: event.organization?.slug || null,
            location: undefined,
            organization: undefined,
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
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        const body = await request.json();

        // If organization, ensure it's their event
        if (session.user.role === 'ORGANIZATION') {
            const existing = await prisma.event.findUnique({ where: { id }, select: { organizationId: true } });
            if (!existing || existing.organizationId !== session.user.id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
                updatedBy: session.user.id,

            }
        });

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
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        // If organization, ensure it's their event
        if (session.user.role === 'ORGANIZATION') {
            const existing = await prisma.event.findUnique({ where: { id }, select: { organizationId: true } });
            if (!existing || existing.organizationId !== session.user.id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
            }
        }

        await prisma.event.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Error deleting event:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
