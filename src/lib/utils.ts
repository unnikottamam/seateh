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
    
    // Support stripping leading 1 if user typed it
    if (digits && digits.startsWith('1') && digits.length > 10) {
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
 * Strips everything except digits from a formatted phone string.
 * Optionally handles the +1 prefix.
 */
export function stripPhoneFormatting(val: string | null | undefined): string {
    if (!val) return '';
    let digits = val.replace(/\D/g, '');
    if (digits.startsWith('1') && digits.length > 10) {
        digits = digits.slice(1);
    }
    return digits.slice(0, 10);
}
