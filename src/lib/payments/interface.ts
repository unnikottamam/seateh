/**
 * Base class for payment providers.
 * All concrete implementations (Stripe, Moneris, etc.) must follow this structure.
 */
export interface PaymentIntentData {
    amount: number
    currency: string
    orderId: string
    gatewayId: string
    items: { name: string; price: number; quantity: number }[]
    customer: { email?: string; name?: string }
}

export interface PaymentIntentResult {
    id: string
    clientSecret?: string
    url?: string
}

export abstract class PaymentProvider {
    /**
     * Creates a payment intent or session.
     */
    abstract createIntent(data: PaymentIntentData): Promise<PaymentIntentResult>;

    /**
     * Verifies the signature of a webhook request.
     */
    abstract verifyWebhook(payload: string, signature: string): Promise<any>;

    /**
     * Formats the total for the specific provider (e.g., to cents for Stripe).
     */
    formatAmount(amount: number): number {
        return Math.round(amount * 100);
    }
}
