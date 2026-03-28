/**
 * GET /api/cron/release-expired
 *
 * Scheduled cleanup job — sweeps stale PENDING orders older than 10 minutes
 * and releases their inventory (seats + GA capacity).
 *
 * Run this every 1 minute via Vercel Cron:
 * In vercel.json:
 * {
 *   "crons": [{ "path": "/api/cron/release-expired", "schedule": "* * * * *" }]
 * }
 *
 * Security: Route is protected by CRON_SECRET header to prevent unauthorized triggering.
 */

import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { releaseOrderInventory } from '@/lib/checkout/order-manager'

const PENDING_TTL_MS = 10 * 60 * 1000 // 10 minutes

export async function GET(request: Request) {
    // ── Verify cron secret ─────────────────────────────────────────────────────
    const authHeader = request.headers.get('authorization')
    const expectedSecret = process.env.CRON_SECRET

    if (expectedSecret && authHeader !== `Bearer ${expectedSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const cutoff = new Date(Date.now() - PENDING_TTL_MS)

        // Find all PENDING orders older than 10 minutes
        const expiredOrders = await prisma.order.findMany({
            where: {
                status: 'PENDING',
                createdAt: { lt: cutoff },
            },
            select: { id: true, eventId: true, seatIds: true },
        })

        if (expiredOrders.length === 0) {
            return NextResponse.json({ released: 0, message: 'No expired orders found.' })
        }

        // Release each order's inventory
        const results = await Promise.allSettled(
            expiredOrders.map(order => releaseOrderInventory(order.id, 'EXPIRED'))
        )

        const succeeded = results.filter(r => r.status === 'fulfilled').length
        const failed = results.filter(r => r.status === 'rejected').length

        console.info(`[cron/release-expired] Released ${succeeded} orders, ${failed} failed.`)

        return NextResponse.json({
            released: succeeded,
            failed,
            total: expiredOrders.length,
        })
    } catch (error) {
        console.error('[cron/release-expired] Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
