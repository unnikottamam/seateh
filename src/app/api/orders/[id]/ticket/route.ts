import { NextResponse } from 'next/server';
import React from 'react';
import { renderToStream } from '@react-pdf/renderer';
import { TicketPDF } from '@/components/TicketPDF';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
    const { id } = params;

    try {
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                event: {
                    include: {
                        location: true
                    }
                }
            }
        });

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        const ALLOWED_STATUSES = ['PAID', 'MANUAL_RESERVED', 'CONFIRMED'];
        if (!ALLOWED_STATUSES.includes(order.status)) {
            return NextResponse.json({ error: 'Order is not confirmed or reserved' }, { status: 400 });
        }

        const seats = await prisma.seat.findMany({
            where: { id: { in: order.seatIds || [] } }
        });

        const fullOrder = { ...order, seats };

        const element = React.createElement(TicketPDF as any, {
            order: fullOrder,
            eventName: order.event?.name || 'Unknown Event',
            eventDate: order.event?.startDate,
            eventEndDate: order.event?.endDate,
            timezone: order.event?.timezone,
            locationName: (order.event as any)?.location?.name,
            ticketSelections: (order as any).ticketSelections ?? [],
        });

        const stream = await renderToStream(element as any);

        return new Response(stream as any, {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="ticket-${order.id.split('-')[0]}.pdf"`
            }
        });
    } catch (err) {
        console.error('Failed to generate PDF ticket:', err);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
