import { stripeProvider } from './stripe-provider';

/**
 * High-level service to manage payments.
 * Currently defaults to Stripe, but architecture supports multiple providers.
 */
class PaymentService {
    constructor() {
        this.provider = stripeProvider; // Default to Stripe
    }

    /**
     * Set a different provider at runtime if needed.
     * @param {PaymentProvider} provider 
     */
    setProvider(provider) {
        this.provider = provider;
    }

    async createCheckoutSession(data) {
        return this.provider.createIntent(data);
    }

    async handleWebhook(payload, signature) {
        return this.provider.verifyWebhook(payload, signature);
    }
}

export const paymentService = new PaymentService();
