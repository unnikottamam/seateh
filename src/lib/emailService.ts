import { Resend } from 'resend';
import OrderConfirmationEmail from '@/emails/OrderConfirmation';
import prisma from '@/lib/prisma';
import * as React from 'react';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendOrderConfirmationEmail(orderId: string, email: string) {
    if (!resend || !email) {
        console.log('Skipping email send: missing resend API key or user email.');
        return false;
    }

    try {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                event: {
                    include: {
                        location: true
                    }
                }
            }
        });

        if (!order) {
            throw new Error(`Order ${orderId} not found`);
        }

        const selectedSeats = await prisma.seat.findMany({
            where: { id: { in: order.seatIds || [] } }
        });

        const normalizedSeats = selectedSeats.map(s => ({
            id: s.id,
            eventId: s.eventId!,
            row: s.row,
            col: s.col,
            rowLabel: s.rowLabel,
            colLabel: s.colLabel,
            level: s.level || undefined,
            type: s.type,
            price: Number(s.price),
        }));

        await resend.emails.send({
            from: 'Ticket System <onboarding@resend.dev>',
            to: email,
            subject: 'Your Ticket Confirmation',
            react: React.createElement(OrderConfirmationEmail, {
                orderId: orderId,
                name: order.name || 'Customer',
                total: Number(order.total),
                seats: normalizedSeats as any,
                ticketSelections: (order as any).ticketSelections as any,
                eventName: order.event?.name || 'Unknown Event',
                eventDate: order.event?.startDate,
                eventEndDate: order.event?.endDate,
                timezone: order.event?.timezone,
                locationName: order.event?.location?.name,
            }),
        });

        return true;
    } catch (error) {
        console.error('Failed to send order confirmation email:', error);
        return false;
    }
}
