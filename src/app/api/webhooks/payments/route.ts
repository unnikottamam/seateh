/**
 * POST /api/webhooks/payments
 *
 * Stripe webhook handler. Verifies signature using the org's gateway secret,
 * then finalizes the order on payment success.
 *
 * On payment_intent.succeeded:
 *  - Marks order.status = PAID
 *  - For seat-based events: marks each seat.status = SOLD and clears lockToken + Redis key
 *  - For GA events: sold count is derived at query time from PAID orders (no counter needed)
 *  - Sends order confirmation email
 *
 * Idempotent: if order is already PAID, skips processing.
 */

import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import prisma from '@/lib/prisma'
import { redis, lockKey } from '@/lib/redis'
import { decrypt } from '@/lib/encryption'
import { sendOrderConfirmationEmail } from '@/lib/emailService'

export async function POST(request: Request) {
    const payload = await request.text()
    const signature = request.headers.get('stripe-signature')

    if (!signature) {
        return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    // ── Resolve which org's gateway to use ─────────────────────────────────────
    // Parse the raw payload (unsigned) to extract gatewayId from metadata.
    // Only used to look up the right signing secret — we trust the verified event object.
    let webhookSecret: string | undefined
    let secretKey: string | undefined

    try {
        const raw = JSON.parse(payload)
        const gatewayId: string | undefined = raw?.data?.object?.metadata?.gatewayId

        if (gatewayId) {
            const gw = await prisma.paymentGateway.findUnique({
                where: { id: gatewayId },
                select: { webhookSecretEncrypted: true, secretKeyEncrypted: true },
            })
            if (gw) {
                webhookSecret = decrypt(gw.webhookSecretEncrypted)
                secretKey = decrypt(gw.secretKeyEncrypted)
            }
        }
    } catch {
        // Parsing failed — will reject below
    }

    if (!webhookSecret || !secretKey) {
        console.error('[webhook] Could not resolve org gateway from payload metadata.')
        return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 400 })
    }

    // ── Verify Stripe signature ────────────────────────────────────────────────
    let event: Stripe.Event
    try {
        const stripe = new Stripe(secretKey)
        event = stripe.webhooks.constructEvent(payload, signature, webhookSecret)
    } catch (err: any) {
        console.error('[webhook] Signature verification failed:', err.message)
        return NextResponse.json({ error: 'Webhook signature invalid' }, { status: 400 })
    }

    // ── Handle events ──────────────────────────────────────────────────────────
    switch (event.type) {
        case 'checkout.session.completed': {
            const session = event.data.object as Stripe.Checkout.Session
            await finalizeOrder(session.metadata?.orderId, session.customer_details?.email ?? null)
            break
        }

        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object as Stripe.PaymentIntent
            await finalizeOrder(paymentIntent.metadata?.orderId, paymentIntent.receipt_email)
            break
        }

        case 'payment_intent.payment_failed': {
            // Log failed payment — do NOT release seats here; the user may retry
            const paymentIntent = event.data.object as Stripe.PaymentIntent
            console.warn(`[webhook] Payment failed for order: ${paymentIntent.metadata?.orderId}`)
            break
        }

        case 'payment_intent.canceled': {
            // Payment intent cancelled by Stripe — release inventory
            const paymentIntent = event.data.object as Stripe.PaymentIntent
            const orderId = paymentIntent.metadata?.orderId
            if (orderId) {
                const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } })
                if (order?.status === 'PENDING') {
                    const { releaseOrderInventory } = await import('@/lib/checkout/order-manager')
                    await releaseOrderInventory(orderId, 'EXPIRED')
                }
            }
            break
        }

        default:
            // Intentionally unhandled — not a concern
            break
    }

    return NextResponse.json({ received: true })
}

// ─── Order Finalization ────────────────────────────────────────────────────────

async function finalizeOrder(orderId: string | undefined | null, stripeEmail: string | null | undefined) {
    if (!orderId) {
        console.warn('[webhook:finalizeOrder] No orderId in metadata')
        return
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } })
    if (!order) {
        console.error(`[webhook:finalizeOrder] Order not found: ${orderId}`)
        return
    }

    // Idempotency guard — webhook may be delivered more than once
    if (order.status === 'PAID' || order.status === 'CONFIRMED') {
        console.info(`[webhook:finalizeOrder] Order ${orderId} already finalized, skipping.`)
        return
    }

    // ── 1. Mark order as PAID ──────────────────────────────────────────────────
    await prisma.order.update({
        where: { id: orderId },
        data: { status: 'PAID', updatedBy: order.userId ?? null },
    })

    // ── 2. Finalize seats (seat-based events) ──────────────────────────────────
    if (order.seatIds && order.seatIds.length > 0) {
        const seatIds = order.seatIds as string[]

        // Mark seats as permanently SOLD in the database
        await prisma.seat.updateMany({
            where: { id: { in: seatIds } },
            data: {
                status: 'SOLD',
                orderId,
                lockToken: null,
                updatedBy: order.userId ?? null,
            },
        })

        // Remove Redis lock keys — DB is now the source of truth for SOLD seats
        if (redis) {
            const pipeline = redis.pipeline()
            seatIds.forEach(id => pipeline.del(lockKey(id)))
            await pipeline.exec()
        }
    }

    // ── 3. GA events: sold count is derived at query-time from PAID orders ─────
    // No counter update needed — useRealtimeSoldCounts and the sold-counts API
    // both aggregate PAID/CONFIRMED orders dynamically, so they will auto-update
    // as soon as the order.status changes propagates via Supabase Realtime.

    // ── 4. Send confirmation email ─────────────────────────────────────────────
    const emailTo = stripeEmail || order.email
    if (emailTo) {
        try {
            await sendOrderConfirmationEmail(orderId, emailTo)
        } catch (emailErr) {
            // Non-fatal — log but don't fail the webhook
            console.error(`[webhook] Failed to send confirmation email for ${orderId}:`, emailErr)
        }
    }
}
