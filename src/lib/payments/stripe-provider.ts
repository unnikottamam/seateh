import Stripe from 'stripe'
import { PaymentProvider, type PaymentIntentData, type PaymentIntentResult } from './interface'

export class StripeProvider extends PaymentProvider {
    private stripe: Stripe | null
    private webhookSecret: string | undefined

    constructor(secretKey?: string, webhookSecret?: string) {
        super()
        const key = secretKey ?? process.env.STRIPE_SECRET_KEY
        this.stripe = key ? new Stripe(key) : null
        this.webhookSecret = webhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET
        if (!this.stripe) {
            console.warn('StripeProvider: no secret key provided — running in mock mode.')
        }
    }

    async createIntent({ amount, currency = 'cad', orderId, gatewayId, customer }: PaymentIntentData): Promise<PaymentIntentResult> {
        if (!this.stripe) {
            return { id: `mock_${Date.now()}`, clientSecret: 'mock_secret' }
        }
        const paymentIntent = await this.stripe.paymentIntents.create({
            amount: this.formatAmount(amount),
            currency,
            automatic_payment_methods: { enabled: true },
            receipt_email: customer?.email,
            metadata: { orderId, gatewayId },
        })
        return {
            id: paymentIntent.id,
            clientSecret: paymentIntent.client_secret || undefined,
            url: undefined,
        } as PaymentIntentResult
    }

    async verifyWebhook(payload: string, signature: string): Promise<any> {
        if (!this.stripe || !this.webhookSecret) {
            throw new Error('Stripe or webhook secret is not configured.')
        }
        return this.stripe.webhooks.constructEvent(payload, signature, this.webhookSecret)
    }
}

// Default singleton using env vars (backward-compatible)
export const stripeProvider = new StripeProvider()
