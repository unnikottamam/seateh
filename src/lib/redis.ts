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
export const LOCK_TTL_SECONDS = 180; // 3 minutes
