import { stripeProvider } from './stripe-provider';
import { type PaymentProvider, type PaymentIntentData, type PaymentIntentResult } from './interface';

/**
 * High-level service to manage payments.
 * Currently defaults to Stripe, but architecture supports multiple providers.
 */
class PaymentService {
    private provider: PaymentProvider;

    constructor() {
        this.provider = stripeProvider; // Default to Stripe
    }

    /**
     * Set a different provider at runtime if needed.
     */
    setProvider(provider: PaymentProvider) {
        this.provider = provider;
    }

    async createCheckoutSession(data: PaymentIntentData): Promise<PaymentIntentResult> {
        return this.provider.createIntent(data);
    }

    async handleWebhook(payload: string, signature: string): Promise<any> {
        return this.provider.verifyWebhook(payload, signature);
    }
}

export const paymentService = new PaymentService();
