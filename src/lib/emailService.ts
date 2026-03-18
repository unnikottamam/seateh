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
            where: { id: orderId }
        });

        if (!order) {
            throw new Error(`Order ${orderId} not found`);
        }

        const selectedSeats = await prisma.seat.findMany({
            where: { id: { in: order.seatIds || [] } }
        });

        const normalizedSeats = selectedSeats.map(s => ({
            id: s.id,
            eventId: s.eventId!, // Explicitly non-null in this context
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
            }),
        });

        return true;
    } catch (error) {
        console.error('Failed to send order confirmation email:', error);
        return false;
    }
}
