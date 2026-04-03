import { NextResponse } from 'next/server';
import React from 'react';
import { renderToStream } from '@react-pdf/renderer';
import { TicketPDF } from '@/components/TicketPDF';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
    const { id } = params;

    try {
        const order = await (prisma.order.findUnique({
            where: { id },
            include: {
                event: {
                    include: {
                        location: true,
                    },
                },
            },
        }) as any);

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

        const orderAny = order as any;
        const eventAny = order.event as any;

        // Resolve tax rate percent for display in PDF
        let taxRatePercent = 0;
        if (eventAny?.taxProvinceCode && eventAny?.taxPaidBy === 'ATTENDEE') {
            try {
                const taxRow = await prisma.$queryRaw<{ total_rate: number }[]>`
                    SELECT total_rate FROM tax_rates WHERE province_code = ${eventAny.taxProvinceCode} LIMIT 1
                `;
                taxRatePercent = taxRow[0]?.total_rate ?? 0;
            } catch { /* leave as 0 */ }
        }

        const element = React.createElement(TicketPDF as any, {
            order: fullOrder,
            eventName: order.event?.name || 'Unknown Event',
            eventDate: order.event?.startDate,
            eventEndDate: order.event?.endDate,
            timezone: order.event?.timezone,
            locationName: eventAny?.location?.name,
            ticketSelections: orderAny.ticketSelections ?? [],
            subtotal: orderAny.subtotal ?? undefined,
            platformFee: orderAny.platformFee ?? 0,
            taxAmount: orderAny.taxAmount ?? 0,
            taxRatePercent,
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
