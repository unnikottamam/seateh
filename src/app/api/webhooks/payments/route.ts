import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import prisma from '@/lib/prisma';
import { decrypt } from '@/lib/encryption';
import { sendOrderConfirmationEmail } from '@/lib/emailService';

export async function POST(request: Request) {
    const payload = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
        return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    // ── Resolve which org's gateway to use ────────────────────────────────────
    // Parse the raw payload (unsigned) to extract gatewayId from metadata.
    // We use this only to look up the right signing secret — the actual event
    // object we trust comes from constructEvent() after signature verification.
    let webhookSecret: string | undefined;
    let secretKey: string | undefined;

    try {
        const raw = JSON.parse(payload);
        const gatewayId: string | undefined = raw?.data?.object?.metadata?.gatewayId;

        if (gatewayId) {
            const gw = await prisma.paymentGateway.findUnique({
                where: { id: gatewayId },
                select: { webhookSecretEncrypted: true, secretKeyEncrypted: true },
            });
            if (gw) {
                webhookSecret = decrypt(gw.webhookSecretEncrypted);
                secretKey = decrypt(gw.secretKeyEncrypted);
            }
        }
    } catch {
        // Parsing failed — will reject below
    }

    if (!webhookSecret || !secretKey) {
        console.error('Webhook: could not resolve org gateway from payload metadata.');
        return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 400 });
    }

    // ── Verify signature with the org's webhook secret ────────────────────────
    let event: Stripe.Event;
    try {
        const stripe = new Stripe(secretKey);
        event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (err: any) {
        console.error('Webhook signature verification failed:', err.message);
        return NextResponse.json({ error: 'Webhook Error' }, { status: 400 });
    }

    // ── Handle events ─────────────────────────────────────────────────────────
    switch (event.type) {
        case 'checkout.session.completed': {
            const session = event.data.object as Stripe.Checkout.Session;
            await finalizeOrder(session.metadata?.orderId, session.customer_details?.email);
            break;
        }

        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            await finalizeOrder(paymentIntent.metadata?.orderId, paymentIntent.receipt_email);
            break;
        }

        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    return NextResponse.json({ received: true });
}

async function finalizeOrder(orderId: string | undefined | null, stripeEmail: string | null | undefined) {
    if (!orderId) return;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.status === 'PAID') return;

    await prisma.order.update({
        where: { id: orderId },
        data: { status: 'PAID', updatedBy: order.userId || null },
    });

    if (order.seatIds && order.seatIds.length > 0) {
        await prisma.seat.updateMany({
            where: { id: { in: order.seatIds } },
            data: { status: 'SOLD', orderId, lockToken: null, updatedBy: order.userId || null },
        });
    }

    // Use email from Stripe event; fall back to what we stored on the order
    const emailTo = stripeEmail || order.email;
    if (emailTo) {
        await sendOrderConfirmationEmail(orderId, emailTo);
    }
}
