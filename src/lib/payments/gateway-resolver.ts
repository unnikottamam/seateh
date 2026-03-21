import prisma from '@/lib/prisma'
import { decrypt } from '@/lib/encryption'
import { StripeProvider } from './stripe-provider'

export interface ResolvedGateway {
    id: string
    publishableKey: string
    secretKey: string
    webhookSecret: string | null
    provider: StripeProvider
}

/**
 * Resolves the payment gateway for an event.
 * Priority: event-specific gateway > org default gateway.
 * Returns null if no gateway configured or event is free.
 */
export async function resolveGatewayForEvent(eventId: string): Promise<ResolvedGateway | null> {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { isFree: true, paymentGatewayId: true, organizationId: true },
    })
    if (!event || event.isFree) return null

    let gw = null

    if (event.paymentGatewayId) {
        gw = await prisma.paymentGateway.findUnique({ where: { id: event.paymentGatewayId } })
    }

    if (!gw && event.organizationId) {
        gw = await prisma.paymentGateway.findFirst({
            where: { organizationId: event.organizationId, isDefault: true },
        })
    }

    if (!gw) return null

    const secretKey = decrypt(gw.secretKeyEncrypted)
    const webhookSecret = gw.webhookSecretEncrypted ? decrypt(gw.webhookSecretEncrypted) : null

    return {
        id: gw.id,
        publishableKey: gw.publishableKey,
        secretKey,
        webhookSecret,
        provider: new StripeProvider(secretKey, webhookSecret ?? undefined),
    }
}
