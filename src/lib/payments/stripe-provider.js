import Stripe from 'stripe';
import { PaymentProvider } from './interface';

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

    async createIntent({ amount, currency = 'cad', orderId, items, customer }) {
        if (!stripe) {
            // Mock response for development without keys
            return { id: `mock_${Date.now()}`, url: `/success?orderId=${orderId}&mock=true` };
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'], // Add 'interac_present' etc if using specific terminals, or 'acss_debit' for pre-auth
            line_items: items.map(item => ({
                price_data: {
                    currency,
                    product_data: {
                        name: item.name,
                        description: item.description,
                    },
                    unit_amount: this.formatAmount(item.price),
                },
                quantity: item.quantity || 1,
            })),
            mode: 'payment',
            success_url: `${process.env.NEXTAUTH_URL}/success?orderId=${orderId}`,
            cancel_url: `${process.env.NEXTAUTH_URL}/checkout?orderId=${orderId}&canceled=true`,
            customer_email: customer.email,
            metadata: {
                orderId
            }
        });

        return { id: session.id, url: session.url };
    }

    async verifyWebhook(payload, signature) {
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
