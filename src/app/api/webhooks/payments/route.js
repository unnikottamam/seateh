import { NextResponse } from 'next/server';
import { paymentService } from '@/lib/payments/service';
import { supabaseAdmin } from '@/lib/supabase';
import { Resend } from 'resend';
import OrderConfirmationEmail from '@/emails/OrderConfirmation';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function POST(request) {
    const payload = await request.text();
    const signature = request.headers.get('stripe-signature');

    let event;

    try {
        event = await paymentService.handleWebhook(payload, signature);
    } catch (err) {
        console.error(`Webhook signature verification failed.`, err.message);
        return NextResponse.json({ error: 'Webhook Error' }, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
        case 'checkout.session.completed':
            const session = event.data.object;
            const orderId = session.metadata.orderId;

            await finalizeOrder(orderId, session.customer_details?.email);
            break;

        case 'payment_intent.succeeded':
            const paymentIntent = event.data.object;
            // Handle PI if not using Checkout
            break;

        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    return NextResponse.json({ received: true });
}

async function finalizeOrder(orderId, email) {
    // Fetch order
    const { data: order } = await supabaseAdmin
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

    if (!order || order.status === 'PAID') return;

    // 1. Mark order as paid
    await supabaseAdmin
        .from('orders')
        .update({ status: 'PAID' })
        .eq('id', orderId);

    // 2. Mark seats as SOLD
    if (order.seat_ids && order.seat_ids.length > 0) {
        await supabaseAdmin
            .from('seats')
            .update({
                status: 'SOLD',
                order_id: orderId,
                lock_token: null
            })
            .in('id', order.seat_ids);
    }

    // 3. Send Confirmation Email
    if (resend && email) {
        // Fetch full seat details for a better email
        const { data: selectedSeats } = await supabaseAdmin
            .from('seats')
            .select('*')
            .in('id', order.seat_ids || []);

        const normalizedSeats = (selectedSeats || []).map(s => ({
            id: s.id,
            eventId: s.event_id,
            row: s.row,
            col: s.col,
            level: s.level,
            type: s.type,
            price: Number(s.price),
        }));

        try {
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
        } catch (error) {
            console.error('Failed to send webhook confirmation email:', error);
        }
    }
}
