import { type PaymentProvider, type PaymentIntentData, type PaymentIntentResult } from './interface';

/**
 * High-level service to manage payments.
 * Provider must be set explicitly per-request via setProvider()
 * using a gateway resolved from the organization's PaymentGateway record.
 */
class PaymentService {
    private provider: PaymentProvider | null = null;

    setProvider(provider: PaymentProvider) {
        this.provider = provider;
    }

    async createCheckoutSession(data: PaymentIntentData): Promise<PaymentIntentResult> {
        if (!this.provider) throw new Error('No payment provider configured.');
        return this.provider.createIntent(data);
    }

    async handleWebhook(payload: string, signature: string): Promise<any> {
        if (!this.provider) throw new Error('No payment provider configured.');
        return this.provider.verifyWebhook(payload, signature);
    }
}

export const paymentService = new PaymentService();
