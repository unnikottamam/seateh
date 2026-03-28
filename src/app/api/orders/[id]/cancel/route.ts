/**
 * POST /api/orders/[id]/cancel
 *
 * Cancels a PENDING order and releases all associated inventory.
 * Called by the frontend when a user explicitly closes the checkout modal.
 * Uses the shared releaseOrderInventory helper to ensure consistent cleanup.
 */

import { NextResponse } from 'next/server'
import { releaseOrderInventory } from '@/lib/checkout/order-manager'
import prisma from '@/lib/prisma'

export async function POST(_request: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params

        const order = await prisma.order.findUnique({
            where: { id },
            select: { status: true },
        })

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 })
        }

        // Only cancel PENDING orders — if already PAID, do nothing (race between user cancel and webhook)
        if (order.status !== 'PENDING') {
            return NextResponse.json({ success: true, skipped: true })
        }

        await releaseOrderInventory(id, 'CANCELLED')

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('[orders/cancel] Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
