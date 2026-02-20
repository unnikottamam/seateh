import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { redis, lockKey } from '@/lib/redis';
import Stripe from 'stripe';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { paymentService } from '@/lib/payments/service';

const stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

export async function POST(request) {
    try {
        const session = await getServerSession(authOptions);
        console.log("Checkout API Session:", !!session, session?.user?.role);

        const { name, email, seats, lockToken } = await request.json();

        if (!seats || seats.length === 0) {
            return NextResponse.json({ error: 'No seats selected' }, { status: 400 });
        }

        // 1. Validate seats are available or locked by this token
        // We fetch fresh data from Supabase to be sure
        const seatIds = seats.map(s => s.id);
        const eventId = seats[0]?.eventId;

        if (!eventId) {
            return NextResponse.json({ error: 'Missing event information' }, { status: 400 });
        }

        const { data: dbSeats, error: fetchError } = await supabaseAdmin
            .from('seats')
            .select('*')
            .in('id', seatIds);

        if (fetchError) {
            return NextResponse.json({ error: fetchError.message }, { status: 500 });
        }

        // Ensure all seats are either AVAILABLE or Locked by US (checked via token)
        const invalid = dbSeats.filter(s =>
            s.status !== 'AVAILABLE' && (s.status === 'LOCKED' && s.lock_token !== lockToken)
            || s.status === 'SOLD'
        );

        if (invalid.length > 0 || dbSeats.length !== seatIds.length) {
            return NextResponse.json({ error: 'Some seats are no longer available', seats: invalid }, { status: 409 });
        }

        // Use ONLY DB prices to calculate total
        const totalAmount = dbSeats.reduce((sum, seat) => sum + Number(seat.price), 0);

        // 2. Create Order in Supabase (Pending)
        const { data: order, error: orderError } = await supabaseAdmin
            .from('orders')
            .insert({
                name: session?.user?.name || name,
                email: session?.user?.email || email,
                user_id: session?.user?.id || null,
                event_id: eventId,
                total: totalAmount,
                status: stripe ? 'PENDING' : 'PAID',
                item_count: seats.length,
                seat_ids: seatIds
            })
            .select()
            .single();

        if (orderError) {
            return NextResponse.json({ error: orderError.message }, { status: 500 });
        }

        // 3. Update Seats (Confirm or Lock)
        if (!stripe) {
            // Confirm seats immediately for mock demo

            // Delete Redis locks
            const redisPipeline = redis.pipeline();
            seatIds.forEach(id => redisPipeline.del(lockKey(id)));
            await redisPipeline.exec();

            // Update Supabase to SOLD
            const { error: updateError } = await supabaseAdmin
                .from('seats')
                .update({
                    status: 'SOLD',
                    order_id: order.id,
                    lock_token: null
                })
                .in('id', seatIds);

            if (updateError) {
                return NextResponse.json({ error: updateError.message }, { status: 500 });
            }

            // Send Email (Mock or Real)
            const { mailer } = require('@/lib/mailer');
            await mailer.sendOrderConfirmation(email, {
                orderId: order.id,
                name: name,
                total: totalAmount,
                seats: seats,
            });

            return NextResponse.json({ success: true, mock: true });
        }

        // Create Checkout Session via standard PaymentService (Stripe default)
        try {
            const paymentSession = await paymentService.createCheckoutSession({
                amount: totalAmount,
                currency: 'cad',
                orderId: order.id,
                items: dbSeats.map(seat => ({
                    name: `Seat ${seat.row}-${seat.col} (${seat.type})`,
                    price: Number(seat.price),
                    quantity: 1
                })),
                customer: {
                    email: session?.user?.email || email,
                    name: session?.user?.name || name
                }
            });

            if (paymentSession.url) {
                return NextResponse.json({ url: paymentSession.url });
            }

            return NextResponse.json({
                success: true,
                orderId: order.id,
                paymentIntent: paymentSession.id
            });
        } catch (paymentError) {
            console.error('Payment Error:', paymentError);
            // On hard failure, release locks (optional, or let them expire)
            if (lockToken) {
                const redisPipeline = redis.pipeline();
                seatIds.forEach(id => redisPipeline.del(lockKey(id)));
                await redisPipeline.exec();

                await supabaseAdmin
                    .from('seats')
                    .update({ status: 'AVAILABLE', lock_token: null })
                    .in('id', seatIds);
            }
            return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 });
        }

    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
