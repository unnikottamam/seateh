import { Resend } from 'resend';
import OrderConfirmationEmail from '@/emails/OrderConfirmation';
import prisma from '@/lib/prisma';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendOrderConfirmationEmail(orderId, email) {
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
            eventId: s.eventId,
            row: s.row,
            col: s.col,
            level: s.level,
            type: s.type,
            price: Number(s.price),
        }));

        await resend.emails.send({
            from: 'Ticket System <onboarding@resend.dev>',
            to: email,
            subject: 'Your Ticket Confirmation',
            react: OrderConfirmationEmail({
                orderId: orderId,
                name: order.name,
                total: Number(order.total),
                seats: normalizedSeats,
            }),
        });

        return true;
    } catch (error) {
        console.error('Failed to send order confirmation email:', error);
        return false;
    }
}
