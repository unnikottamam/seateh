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
