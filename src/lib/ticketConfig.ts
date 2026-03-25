// Shared ticket config types and helpers — no "use client", safe for server + client imports

export interface TicketCategory {
    label: string
    ageHint?: string
    requiresSeat: boolean
}

export interface TicketTypeV2 {
    name: string
    maxTickets: number
    description?: string
    basePrice?: number                      // price when no categories are defined
    prices: Record<string, number>          // categoryLabel → price (when categories exist)
    disabledCategories?: string[]           // category labels disabled for this type
}

export interface SectionCategoryPricing {
    price: number
    enabled: boolean
}

export interface SectionPricing {
    sectionName: string
    prices: Record<string, number> // categoryLabel → price (legacy / event-level)
    categoryPricing?: Record<string, SectionCategoryPricing> // venue-level per-category config
}

export interface EventTicketConfig {
    version: 2
    categories: TicketCategory[]
    ticketTypes?: TicketTypeV2[]      // TICKET_ONLY
    sectionPricing?: SectionPricing[] // SEAT_SELECTION
}

// Legacy shape (v1) kept for type-safe reads during migration
export interface TicketSubType {
    label: string
    ageHint?: string
    price: number
    requiresSeat: boolean
}
export interface TicketType {
    name: string
    price: number
    maxTickets: number
    description?: string
    hasSubTypes?: boolean
    subTypes?: TicketSubType[]
}

/** Normalise whatever is stored in the DB into EventTicketConfig v2 */
export function normaliseTicketConfig(raw: unknown): EventTicketConfig {
    if (raw && typeof raw === "object" && (raw as any).version === 2) {
        return raw as EventTicketConfig;
    }
    // v1 legacy or empty → return blank v2 config
    return { version: 2, categories: [], ticketTypes: [] };
}
