/**
 * Base class for payment providers.
 * All concrete implementations (Stripe, Moneris, etc.) must follow this structure.
 */
export class PaymentProvider {
    /**
     * Creates a payment intent or session.
     * @param {Object} data - { amount, currency, orderId, items, customer }
     * @returns {Promise<{ id: string, clientSecret?: string, url?: string }>}
     */
    async createIntent(data) {
        throw new Error("Method 'createIntent' must be implemented.");
    }

    /**
     * Verifies the signature of a webhook request.
     * @param {string} payload - Raw body text.
     * @param {string} signature - Signature header.
     * @returns {Promise<Object>} - Parsed and verified event object.
     */
    async verifyWebhook(payload, signature) {
        throw new Error("Method 'verifyWebhook' must be implemented.");
    }

    /**
     * Formats the total for the specific provider (e.g., to cents for Stripe).
     * @param {number} amount
     * @returns {number}
     */
    formatAmount(amount) {
        return Math.round(amount * 100);
    }
}
