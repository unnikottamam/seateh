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
            where: { id: { in: (order.seatIds as string[]) || [] } }
        });

        const normalizedSeats = selectedSeats.map(s => ({
            id: s.id,
            eventId: s.eventId!,
            row: s.row,
            col: s.col,
            rowLabel: s.rowLabel ?? undefined,
            colLabel: s.colLabel ?? undefined,
            level: s.level ?? undefined,
            type: s.type,
            price: Number(s.price),
        }));

        type TicketSel = {
            name: string
            categoryLabel?: string
            subType?: string
            price: number
            quantity: number
            requiresSeat?: boolean
        };
        const ticketSelections = (order.ticketSelections as TicketSel[] | null) ?? undefined;

        await resend.emails.send({
            from: process.env.EMAIL_FROM || 'Ticket System <onboarding@resend.dev>',
            to: email,
            subject: 'Your Ticket Confirmation',
            react: React.createElement(OrderConfirmationEmail, {
                orderId: orderId,
                firstName: (order as unknown as { firstName: string }).firstName || '',
                lastName: (order as unknown as { lastName: string }).lastName || '',
                total: Number(order.total),
                seats: normalizedSeats,
                ticketSelections,
                eventName: order.event?.name || 'Unknown Event',
                eventDate: order.event?.startDate ?? null,
                eventEndDate: order.event?.endDate ?? null,
                timezone: order.event?.timezone ?? undefined,
                locationName: order.event?.location?.name ?? undefined,
            }),
        });

        return true;
    } catch (error) {
        console.error('Failed to send order confirmation email:', error);
        return false;
    }
}
