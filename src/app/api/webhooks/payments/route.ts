import { NextResponse } from 'next/server';
import { paymentService } from '@/lib/payments/service';
import prisma from '@/lib/prisma';
import { sendOrderConfirmationEmail } from '@/lib/emailService';

export async function POST(request: Request) {
    const payload = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
        return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    let event: any;

    try {
        event = await paymentService.handleWebhook(payload, signature);
    } catch (err: any) {
        console.error(`Webhook signature verification failed.`, err.message);
        return NextResponse.json({ error: 'Webhook Error' }, { status: 400 });
    }

    switch (event.type) {
        case 'checkout.session.completed': {
            const session = event.data.object;
            const orderId = session.metadata.orderId;
            await finalizeOrder(orderId, session.customer_details?.email);
            break;
        }

        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object;
            const orderIdPI = paymentIntent.metadata?.orderId;
            await finalizeOrder(orderIdPI, paymentIntent.receipt_email);
            break;
        }

        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    return NextResponse.json({ received: true });
}

async function finalizeOrder(orderId: string | undefined, email: string | null | undefined) {
    if (!orderId) return;

    const order = await prisma.order.findUnique({
        where: { id: orderId }
    });

    if (!order || order.status === 'PAID') return;

    await prisma.order.update({
        where: { id: orderId },
        data: { 
            status: 'PAID',
            updatedBy: order.userId || null
        }
    });

    if (order.seatIds && order.seatIds.length > 0) {
        await prisma.seat.updateMany({
            where: { id: { in: order.seatIds } },
            data: {
                status: 'SOLD',
                orderId: orderId,
                lockToken: null,
                updatedBy: order.userId || null
            }
        });
    }

    if (email) {
        await sendOrderConfirmationEmail(orderId, email);
    }
}
