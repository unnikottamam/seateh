import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = await params;

        // Return booked/locked seat coordinates for this location across all its events
        const events = await prisma.event.findMany({
            where: { locationId: id },
            select: { id: true },
        });
        const eventIds = events.map(e => e.id);

        // Only 'SOLD' seats are permanently occupied (purchased or manually reserved).
        // 'LOCKED' is a transient checkout state that expires via Redis TTL.
        const bookedSeats = eventIds.length > 0
            ? await prisma.seat.findMany({
                where: {
                    eventId: { in: eventIds },
                    status: 'SOLD',
                },
                select: { row: true, col: true, level: true, type: true, status: true },
            })
            : [];

        return NextResponse.json({ bookedSeats });
    } catch (error) {
        console.error('Error fetching location booking data:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = await params;
        const body = await request.json();

        // Check for booked or locked seats in any event attached to this location
        const events = await prisma.event.findMany({
            where: { locationId: id },
            select: { id: true },
        });
        const eventIds = events.map(e => e.id);

        if (eventIds.length > 0) {
            // Only 'SOLD' seats are permanently occupied.
            const bookedSeats = await prisma.seat.findMany({
                where: {
                    eventId: { in: eventIds },
                    status: 'SOLD',
                },
                select: { row: true, col: true, level: true, type: true, status: true },
            });

            if (bookedSeats.length > 0) {
                const incomingMap = body.seatingMap || [];

                // Helper: convert row number to letter label (1→A, 2→B ...)
                function rowToLabel(row) {
                    let label = '';
                    while (row > 0) {
                        row--;
                        label = String.fromCharCode(65 + (row % 26)) + label;
                        row = Math.floor(row / 26);
                    }
                    return label;
                }

                // Detect any booked/locked seat that was removed or had its type changed.
                // Match by row+col (level-agnostic) to handle level name drift between
                // the builder state and what was stored in the DB.
                const conflictingSeats = [];
                for (const bs of bookedSeats) {
                    const matchIncoming = incomingMap.find(
                        s => s.row === bs.row && s.col === bs.col
                    );
                    if (!matchIncoming) {
                        // Seat was removed (erased to GAP)
                        conflictingSeats.push({ ...bs, issue: 'removed' });
                    } else if (matchIncoming.type !== bs.type) {
                        // Seat type was changed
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
                eventName: body.eventName,
                rows: body.rows,
                cols: body.cols,
                sections: body.sections,
                seatingMap: body.seatingMap,
                levels: body.levels,
                updatedBy: session.user.id,
            },
        });

        return NextResponse.json(location);
    } catch (error) {
        console.error('Error updating location:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request, { params }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = await params;

        await prisma.location.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting location:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
