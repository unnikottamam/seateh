import { NextResponse } from 'next/server';
import { renderToStream } from '@react-pdf/renderer';
import { TicketPDF } from '@/components/TicketPDF';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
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

        if (order.status !== 'PAID') {
            return NextResponse.json({ error: 'Order is not paid completely' }, { status: 400 });
        }

        const seats = await prisma.seat.findMany({
            where: { id: { in: order.seatIds || [] } }
        });

        const fullOrder = { ...order, seats };

        const stream = await renderToStream(
            <TicketPDF
                order={fullOrder}
                eventName={order.event?.name || 'Unknown Event'}
                eventDate={order.event?.date}
                locationName={order.event?.location?.name}
            />
        );

        return new Response(stream, {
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
