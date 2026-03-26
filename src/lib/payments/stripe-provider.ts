import Stripe from 'stripe'
import { PaymentProvider, type PaymentIntentData, type PaymentIntentResult } from './interface'

export class StripeProvider extends PaymentProvider {
    private stripe: Stripe
    private webhookSecret: string

    constructor(secretKey: string, webhookSecret: string) {
        super()
        this.stripe = new Stripe(secretKey)
        this.webhookSecret = webhookSecret
    }

    async createIntent({ amount, currency = 'cad', orderId, gatewayId, customer }: PaymentIntentData): Promise<PaymentIntentResult> {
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
        return this.stripe.webhooks.constructEvent(payload, signature, this.webhookSecret)
    }
}
