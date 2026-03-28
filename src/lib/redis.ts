import { Redis } from '@upstash/redis';

/**
 * Singleton Upstash Redis client.
 * Used exclusively on the server for seat lock TTL management.
 */
export const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Key helpers
export const lockKey = (seatId: string) => `seat:${seatId}:lock`;

/** TTL for initial seat selection lock: 3 minutes */
export const LOCK_TTL_SECONDS = 180;

/** TTL extension when user proceeds to payment: 10 minutes */
export const PAYMENT_TTL_SECONDS = 600;

/** PENDING order window for GA ticket-only events: 10 minutes in ms */
export const PENDING_ORDER_TTL_MS = PAYMENT_TTL_SECONDS * 1000;

