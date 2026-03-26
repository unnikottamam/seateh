import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { rowToLabel } from '@/lib/utils';
import { type Seat } from '@/components/admin/SeatingBuilder';

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        // Return booked/locked seat coordinates for this location across all its events
        const events = await prisma.event.findMany({
            where: { locationId: id },
            select: { id: true },
        });
        const eventIds = events.map(e => e.id);

        const bookedSeats = eventIds.length > 0
            ? await prisma.seat.findMany({
                where: {
                    eventId: { in: eventIds },
                    status: 'SOLD',
                },
                select: { row: true, col: true, level: true, type: true, status: true },
            })
            : [];

        const location = await prisma.location.findUnique({ where: { id } });
        if (!location) return NextResponse.json({ error: 'Not found' }, { status: 404 });

        return NextResponse.json({ bookedSeats, status: (location as any).status, sections: location.sections, name: location.name });
    } catch (error: any) {
        console.error('Error fetching location booking data:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

function internalRowToLabel(row: number) {
    return rowToLabel(row);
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

        // Check for booked or locked seats in any event attached to this location
        const events = await prisma.event.findMany({
            where: { locationId: id },
            select: { id: true },
        });
        const eventIds = events.map(e => e.id);

        if (eventIds.length > 0) {
            const bookedSeats = await prisma.seat.findMany({
                where: {
                    eventId: { in: eventIds },
                    status: 'SOLD',
                },
                select: { row: true, col: true, level: true, type: true, status: true },
            });

            if (bookedSeats.length > 0) {
                const incomingMap: Seat[] = body.seatingMap || [];

                const conflictingSeats = [];
                for (const bs of bookedSeats) {
                    const matchIncoming = incomingMap.find(
                        s => s.row === bs.row && s.col === bs.col
                    );
                    if (!matchIncoming) {
                        conflictingSeats.push({ ...bs, issue: 'removed' });
                    } else if (matchIncoming.type !== bs.type) {
                        conflictingSeats.push({ ...bs, newType: matchIncoming.type, issue: 'type changed' });
                    }
                }

                if (conflictingSeats.length > 0) {
                    const seatList = conflictingSeats
                        .map(s => `Seat ${rowToLabel(s.row)}-${s.col} (${s.level}) — sold/booked`)
                        .join('\n');
                    return NextResponse.json({
                        error: `Cannot modify ${conflictingSeats.length} seat(s) that are already sold or booked:\n${seatList}`,
                        conflictingSeats,
                    }, { status: 409 });
                }
            }
        }

        const location = await prisma.location.update({
            where: { id },
            data: {
                name: body.name,
                address: body.address,
                city: body.city !== undefined ? body.city : undefined,
                province: body.province !== undefined ? body.province : undefined,
                postCode: body.postCode !== undefined ? body.postCode : undefined,
                eventName: body.eventName,
                rows: body.rows,
                cols: body.cols,
                sections: body.sections,
                seatingMap: body.seatingMap,
                ticketCategories: body.ticketCategories !== undefined ? body.ticketCategories : undefined,
                levels: body.levels,
                updatedBy: session.user.id,
            },
        });

        return NextResponse.json(location);
    } catch (error: any) {
        console.error('Error updating location:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        await prisma.location.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Error deleting location:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
