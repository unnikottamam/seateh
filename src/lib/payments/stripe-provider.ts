import Stripe from 'stripe';
import { PaymentProvider, type PaymentIntentData, type PaymentIntentResult } from './interface';

const stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

export class StripeProvider extends PaymentProvider {
    constructor() {
        super();
        if (!stripe) {
            console.warn("Stripe secret key is missing. Stripe provider will be in inactive mode.");
        }
    }

    async createIntent({ amount, currency = 'cad', orderId, items, customer }: PaymentIntentData): Promise<PaymentIntentResult> {
        if (!stripe) {
            // Mock response for development without keys
            return { id: `mock_${Date.now()}`, clientSecret: 'mock_secret' };
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount: this.formatAmount(amount),
            currency: currency,
            automatic_payment_methods: {
                enabled: true,
            },
            receipt_email: customer?.email,
            metadata: {
                orderId
            }
        });

        return { 
            id: paymentIntent.id, 
            clientSecret: paymentIntent.client_secret || undefined,
            url: undefined // Explicitly set as undefined if not used for Intents
        } as PaymentIntentResult;
    }

    async verifyWebhook(payload: string, signature: string): Promise<any> {
        if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
            throw new Error("Stripe or Webhook secret is not configured.");
        }

        return stripe.webhooks.constructEvent(
            payload,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    }
}

// Singleton instance
export const stripeProvider = new StripeProvider();
