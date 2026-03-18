import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis, lockKey } from '@/lib/redis';
import Stripe from 'stripe';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { paymentService } from '@/lib/payments/service';

const stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

interface CheckoutRequest {
    name: string
    email: string
    seats: { id: string; eventId: string; row: number; col: number; type: string }[]
    lockToken: string
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        
        const body: CheckoutRequest = await request.json();
        const { name, email, seats, lockToken } = body;

        if (!seats || seats.length === 0) {
            return NextResponse.json({ error: 'No seats selected' }, { status: 400 });
        }

        const seatIds = seats.map(s => s.id);
        const eventId = seats[0]?.eventId;

        if (!eventId) {
            return NextResponse.json({ error: 'Missing event information' }, { status: 400 });
        }

        const dbSeats = await prisma.seat.findMany({
            where: {
                id: { in: seatIds }
            }
        });

        const invalid = dbSeats.filter(s =>
            s.status !== 'AVAILABLE' && (s.status === 'LOCKED' && s.lockToken !== lockToken)
            || s.status === 'SOLD'
        );

        if (invalid.length > 0 || dbSeats.length !== seatIds.length) {
            return NextResponse.json({ error: 'Some seats are no longer available', seats: invalid }, { status: 409 });
        }

        const totalAmount = dbSeats.reduce((sum, seat) => sum + Number(seat.price), 0);

        const order = await prisma.order.create({
            data: {
                name: session?.user?.name || name,
                email: session?.user?.email || email,
                userId: session?.user?.id || null,
                eventId: eventId,
                total: totalAmount,
                status: stripe ? 'PENDING' : 'PAID',
                itemCount: seats.length,
                seatIds: seatIds,
                createdBy: session?.user?.id || null,
                updatedBy: session?.user?.id || null,
            }
        });

        if (!stripe) {
            if (redis) {
                const redisPipeline = redis.pipeline();
                seatIds.forEach(id => redisPipeline.del(lockKey(id)));
                await redisPipeline.exec();
            }

            await prisma.seat.updateMany({
                where: { id: { in: seatIds } },
                data: {
                    status: 'SOLD',
                    orderId: order.id,
                    lockToken: null
                }
            });

            const { sendOrderConfirmationEmail } = require('@/lib/emailService');
            await sendOrderConfirmationEmail(order.id, email);

            return NextResponse.json({ success: true, mock: true, orderId: order.id });
        }

        try {
            const paymentSession = await paymentService.createCheckoutSession({
                amount: totalAmount,
                currency: 'cad',
                orderId: order.id,
                items: dbSeats.map(seat => ({
                    name: `Seat ${seat.rowLabel || seat.row}-${seat.colLabel || seat.col} (${seat.level ? seat.level + ' ' : ''}${seat.type})`,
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

            if (paymentSession.clientSecret) {
                return NextResponse.json({
                    success: true,
                    orderId: order.id,
                    clientSecret: paymentSession.clientSecret
                });
            }

            return NextResponse.json({
                success: true,
                orderId: order.id,
                paymentIntent: (paymentSession as any).id
            });
        } catch (paymentError) {
            console.error('Payment Error:', paymentError);
            if (lockToken && redis) {
                const redisPipeline = redis.pipeline();
                seatIds.forEach(id => redisPipeline.del(lockKey(id)));
                await redisPipeline.exec();

                await prisma.seat.updateMany({
                    where: { id: { in: seatIds } },
                    data: { status: 'AVAILABLE', lockToken: null }
                });
            }
            return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 });
        }

    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
