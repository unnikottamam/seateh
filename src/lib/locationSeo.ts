/**
 * Shared city/province data and slug utilities for SEO location pages.
 * This is the single source of truth — LocationDialog.tsx references the same city list.
 */

export const CITIES_BY_PROVINCE: { province: string; cities: string[] }[] = [
    { province: 'Alberta', cities: ['Calgary', 'Edmonton', 'Red Deer', 'Lethbridge', 'St. Albert', 'Medicine Hat', 'Grande Prairie', 'Airdrie', 'Spruce Grove', 'Leduc'] },
    { province: 'British Columbia', cities: ['Vancouver', 'Surrey', 'Burnaby', 'Richmond', 'Kelowna', 'Abbotsford', 'Coquitlam', 'Victoria', 'Kamloops', 'Nanaimo', 'Langley', 'Chilliwack'] },
    { province: 'Manitoba', cities: ['Winnipeg', 'Brandon', 'Steinbach', 'Thompson', 'Portage la Prairie'] },
    { province: 'New Brunswick', cities: ['Moncton', 'Saint John', 'Fredericton', 'Dieppe', 'Riverview'] },
    { province: 'Newfoundland and Labrador', cities: ["St. John's", 'Corner Brook', 'Conception Bay South', 'Mount Pearl'] },
    { province: 'Nova Scotia', cities: ['Halifax', 'Dartmouth', 'Sydney', 'Truro', 'New Glasgow'] },
    { province: 'Northwest Territories', cities: ['Yellowknife', 'Hay River', 'Inuvik'] },
    { province: 'Nunavut', cities: ['Iqaluit', 'Rankin Inlet', 'Arviat'] },
    { province: 'Ontario', cities: ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton', 'London', 'Markham', 'Vaughan', 'Kitchener', 'Windsor', 'Richmond Hill', 'Oakville', 'Burlington', 'Greater Sudbury', 'Oshawa', 'Barrie', 'Thunder Bay', 'Waterloo', 'Cambridge', 'Guelph'] },
    { province: 'Prince Edward Island', cities: ['Charlottetown', 'Summerside', 'Stratford'] },
    { province: 'Quebec', cities: ['Montreal', 'Quebec City', 'Laval', 'Gatineau', 'Longueuil', 'Sherbrooke', 'Saguenay', 'Lévis', 'Trois-Rivières', 'Terrebonne', 'Repentigny', 'Brossard'] },
    { province: 'Saskatchewan', cities: ['Saskatoon', 'Regina', 'Prince Albert', 'Moose Jaw', 'Lloydminster'] },
    { province: 'Yukon', cities: ['Whitehorse', 'Dawson City', 'Watson Lake'] },
];

export const PROVINCE_ABBREVIATIONS: Record<string, string> = {
    'Alberta': 'AB',
    'British Columbia': 'BC',
    'Manitoba': 'MB',
    'New Brunswick': 'NB',
    'Newfoundland and Labrador': 'NL',
    'Nova Scotia': 'NS',
    'Northwest Territories': 'NT',
    'Nunavut': 'NU',
    'Ontario': 'ON',
    'Prince Edward Island': 'PE',
    'Quebec': 'QC',
    'Saskatchewan': 'SK',
    'Yukon': 'YT',
};

/** "British Columbia" → "british-columbia", "Lévis" → "levis" */
export function toSlug(str: string): string {
    return str
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')  // strip accents
        .replace(/[^a-z0-9\s-]/g, '')     // strip non-alphanumeric
        .trim()
        .replace(/\s+/g, '-');
}

// Build reverse-lookup maps at module load time (O(1) lookups)
const _slugToProvince = new Map<string, string>();
const _slugToCity = new Map<string, string>();
// provinceSlug → Set of city slugs that belong to it
const _provinceCitySlugs = new Map<string, Set<string>>();

for (const { province, cities } of CITIES_BY_PROVINCE) {
    const provSlug = toSlug(province);
    _slugToProvince.set(provSlug, province);
    const citySet = new Set<string>();
    for (const city of cities) {
        const citySlug = toSlug(city);
        _slugToCity.set(citySlug, city);
        citySet.add(citySlug);
    }
    _provinceCitySlugs.set(provSlug, citySet);
}

/** "british-columbia" → "British Columbia" */
export function provinceFromSlug(slug: string): string {
    return _slugToProvince.get(slug)
        ?? slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/** "grande-prairie" → "Grande Prairie", "st-johns" → "St. John's" */
export function cityFromSlug(slug: string): string {
    return _slugToCity.get(slug)
        ?? slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/** Maps lowercase abbreviation → canonical province slug. e.g. 'ab' → 'alberta' */
export const ABBREVIATION_TO_PROVINCE_SLUG: Record<string, string> = {
    'ab': 'alberta',
    'bc': 'british-columbia',
    'mb': 'manitoba',
    'nb': 'new-brunswick',
    'nl': 'newfoundland-and-labrador',
    'ns': 'nova-scotia',
    'nt': 'northwest-territories',
    'nu': 'nunavut',
    'on': 'ontario',
    'pe': 'prince-edward-island',
    'qc': 'quebec',
    'sk': 'saskatchewan',
    'yt': 'yukon',
};

/**
 * Given a province slug or abbreviation, returns the canonical slug.
 * e.g. 'ab' → 'alberta', 'alberta' → 'alberta', 'unknown' → 'unknown'
 */
export function resolveProvinceSlug(slug: string): string {
    const lower = slug.toLowerCase();
    return ABBREVIATION_TO_PROVINCE_SLUG[lower] ?? lower;
}

/** Returns true if the province slug matches a known province */
export function isKnownProvince(slug: string): boolean {
    return _slugToProvince.has(slug);
}

/** Returns true if the city slug is in the static list for that province */
export function isKnownCity(provinceSlug: string, citySlug: string): boolean {
    return _provinceCitySlugs.get(provinceSlug)?.has(citySlug) ?? false;
}

/** Returns the list of cities for a province (by display name) */
export function getCitiesInProvince(province: string): string[] {
    return CITIES_BY_PROVINCE.find(g => g.province === province)?.cities ?? [];
}
