import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { encrypt } from '@/lib/encryption'

export async function PUT(
    req: Request,
    { params }: { params: { orgId: string; gatewayId: string } }
) {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { orgId, gatewayId } = params

    if ((session?.user as any)?.role === 'ORGANIZATION' && session.user.id !== orgId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const existing = await prisma.paymentGateway.findUnique({ where: { id: gatewayId } })
    if (!existing || existing.organizationId !== orgId) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const body = await req.json()
    const { label, publishableKey, secretKey, webhookSecret, isDefault } = body

    if (publishableKey && !publishableKey.startsWith('pk_')) {
        return NextResponse.json({ error: 'Invalid publishable key format' }, { status: 400 })
    }
    if (secretKey && !secretKey.startsWith('sk_')) {
        return NextResponse.json({ error: 'Invalid secret key format' }, { status: 400 })
    }

    const result = await prisma.$transaction(async (tx) => {
        if (isDefault) {
            await tx.paymentGateway.updateMany({
                where: { organizationId: orgId, id: { not: gatewayId } },
                data: { isDefault: false },
            })
        }

        return tx.paymentGateway.update({
            where: { id: gatewayId },
            data: {
                label: label ?? existing.label,
                publishableKey: publishableKey ?? existing.publishableKey,
                // Only re-encrypt if a new secret key was provided
                secretKeyEncrypted: secretKey ? encrypt(secretKey) : existing.secretKeyEncrypted,
                // null clears it; undefined keeps existing; string re-encrypts
                webhookSecretEncrypted:
                    webhookSecret === null
                        ? null
                        : webhookSecret
                        ? encrypt(webhookSecret)
                        : existing.webhookSecretEncrypted,
                isDefault: isDefault !== undefined ? !!isDefault : existing.isDefault,
                updatedBy: session.user.id,
            },
        })
    })

    return NextResponse.json({
        id: result.id,
        label: result.label,
        provider: result.provider,
        publishableKey: result.publishableKey,
        isDefault: result.isDefault,
        hasWebhookSecret: !!result.webhookSecretEncrypted,
    })
}

export async function DELETE(
    _req: Request,
    { params }: { params: { orgId: string; gatewayId: string } }
) {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { orgId, gatewayId } = params

    if ((session?.user as any)?.role === 'ORGANIZATION' && session.user.id !== orgId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const existing = await prisma.paymentGateway.findUnique({ where: { id: gatewayId } })
    if (!existing || existing.organizationId !== orgId) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Block deletion if future events use this gateway
    const now = new Date()
    const blockedEvents = await prisma.event.findMany({
        where: { paymentGatewayId: gatewayId, startDate: { gte: now } },
        select: { id: true, name: true },
    })
    if (blockedEvents.length > 0) {
        return NextResponse.json(
            { error: 'Cannot delete: gateway is used by upcoming events', events: blockedEvents },
            { status: 409 }
        )
    }

    await prisma.paymentGateway.delete({ where: { id: gatewayId } })
    return NextResponse.json({ success: true })
}
