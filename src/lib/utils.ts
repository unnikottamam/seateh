import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function rowToLabel(row: number): string {
    let label = '';
    while (row > 0) {
        row--;
        label = String.fromCharCode(65 + (row % 26)) + label;
        row = Math.floor(row / 26);
    }
    return label;
}

/**
 * Formats a 10-digit phone number string into the custom format: +1 (XXX) XXX XX-XX
 */
export function formatPhoneNumber(val: string | null | undefined): string {
    if (!val) return '+1';
    let digits = val.replace(/\D/g, '');

    // Strip country code 1 prefix if present
    if (digits.startsWith('1') && digits.length > 10) {
        digits = digits.slice(1);
    }
    digits = digits.slice(0, 10);

    if (digits.length === 0) return '+1';
    if (digits.length <= 3) return `+1 (${digits}`;
    if (digits.length <= 6) return `+1 (${digits.slice(0, 3)}) ${digits.slice(3)}`;
    if (digits.length <= 8) return `+1 (${digits.slice(0, 3)}) ${digits.slice(3, 6)} ${digits.slice(6)}`;
    return `+1 (${digits.slice(0, 3)}) ${digits.slice(3, 6)} ${digits.slice(6, 8)}-${digits.slice(8)}`;
}

/**
 * Strips everything except the 10 local digits from a phone string.
 * Always removes a leading country code 1 (NANP area codes never start with 1).
 */
export function stripPhoneFormatting(val: string | null | undefined): string {
    if (!val) return '';
    let digits = val.replace(/\D/g, '');
    // Always strip leading 1 (country code) — NANP area codes start with 2–9
    if (digits.startsWith('1')) {
        digits = digits.slice(1);
    }
    return digits.slice(0, 10);
}
