import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { encrypt } from '@/lib/encryption'

function safeGateway(gw: any) {
    return {
        id: gw.id,
        label: gw.label,
        provider: gw.provider,
        publishableKey: gw.publishableKey,
        isDefault: gw.isDefault,
        hasWebhookSecret: !!gw.webhookSecretEncrypted,
        createdAt: gw.createdAt,
    }
}

export async function GET(
    _req: Request,
    { params }: { params: { orgId: string } }
) {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { orgId } = params

    // ORGANIZATION users can only access their own gateways
    if ((session?.user as any)?.role === 'ORGANIZATION' && session.user.id !== orgId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const gateways = await prisma.paymentGateway.findMany({
        where: { organizationId: orgId },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    })

    return NextResponse.json(gateways.map(safeGateway))
}

export async function POST(
    req: Request,
    { params }: { params: { orgId: string } }
) {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { orgId } = params

    if ((session?.user as any)?.role === 'ORGANIZATION' && session.user.id !== orgId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const { label, publishableKey, secretKey, webhookSecret, isDefault } = body

    if (!label || !publishableKey || !secretKey || !webhookSecret) {
        return NextResponse.json({ error: 'label, publishableKey, secretKey, and webhookSecret are required' }, { status: 400 })
    }

    // Basic Stripe key format validation
    if (!publishableKey.startsWith('pk_')) {
        return NextResponse.json({ error: 'Invalid publishable key format (must start with pk_)' }, { status: 400 })
    }
    if (!secretKey.startsWith('sk_')) {
        return NextResponse.json({ error: 'Invalid secret key format (must start with sk_)' }, { status: 400 })
    }

    const result = await prisma.$transaction(async (tx) => {
        // If setting as default, clear other defaults first
        if (isDefault) {
            await tx.paymentGateway.updateMany({
                where: { organizationId: orgId },
                data: { isDefault: false },
            })
        }

        return tx.paymentGateway.create({
            data: {
                organizationId: orgId,
                label,
                provider: 'STRIPE',
                publishableKey,
                secretKeyEncrypted: encrypt(secretKey),
                webhookSecretEncrypted: webhookSecret ? encrypt(webhookSecret) : null,
                isDefault: !!isDefault,
                createdBy: session.user.id,
                updatedBy: session.user.id,
            },
        })
    })

    return NextResponse.json(safeGateway(result), { status: 201 })
}
