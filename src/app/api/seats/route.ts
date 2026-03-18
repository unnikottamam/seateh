import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get('eventId');

    if (!eventId) {
        return NextResponse.json({ error: 'Event ID is required' }, { status: 400 });
    }

    try {
        const seats = await prisma.seat.findMany({
            where: { eventId: eventId },
            orderBy: [
                { row: 'asc' },
                { col: 'asc' }
            ]
        });

        return NextResponse.json(seats);
    } catch (error) {
        console.error('Error fetching seats:', error);
        return NextResponse.json({ error: 'Failed to fetch seats' }, { status: 500 });
    }
}
