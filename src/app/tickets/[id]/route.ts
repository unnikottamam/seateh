import { NextResponse } from 'next/server';
import React from 'react';
import { renderToStream } from '@react-pdf/renderer';
import { TicketPDF } from '@/components/TicketPDF';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ALLOWED_STATUSES = ['PAID', 'MANUAL_RESERVED', 'CONFIRMED'];

export async function GET(_request: Request, { params }: { params: { id: string } }) {
    const { id } = params;

    try {
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                event: {
                    include: { location: true },
                },
            },
        });

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        if (!ALLOWED_STATUSES.includes(order.status)) {
            return NextResponse.json({ error: 'Ticket not available' }, { status: 400 });
        }

        const seats = await prisma.seat.findMany({
            where: { id: { in: order.seatIds || [] } },
        });

        const normalizedSeats = seats.map(s => ({
            ...s,
            rowLabel: s.rowLabel ?? undefined,
            colLabel: s.colLabel ?? undefined,
            level: s.level ?? undefined,
            price: Number(s.price),
        }));

        const fullOrder = { ...order, seats: normalizedSeats };

        const element = React.createElement(TicketPDF, {
            order: fullOrder,
            eventName: order.event?.name || 'Unknown Event',
            eventDate: order.event?.startDate || null,
            eventEndDate: order.event?.endDate || null,
            timezone: order.event?.timezone ?? undefined,
            locationName: order.event?.location?.name,
            ticketSelections: (order as unknown as { ticketSelections?: any[] }).ticketSelections ?? [],
        });

        const stream = await renderToStream(element as any);

        const shortId = id.split('-')[0];
        return new Response(stream as any, {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="ticket-${shortId}.pdf"`,
            },
        });
    } catch (err) {
        console.error('Failed to generate PDF ticket:', err);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
