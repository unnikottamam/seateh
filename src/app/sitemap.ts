import { type MetadataRoute } from 'next';
import prisma from '@/lib/prisma';
import { CITIES_BY_PROVINCE, toSlug } from '@/lib/locationSeo';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const now = new Date();

    // ── Static pages ──────────────────────────────────────────────────────────
    const staticPages: MetadataRoute.Sitemap = [
        { url: APP_URL, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
        { url: `${APP_URL}/events`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    ];

    // ── Published event pages ─────────────────────────────────────────────────
    const events = await prisma.event.findMany({
        where: { status: 'PUBLISHED', deletedAt: null, startDate: { gte: now } },
        select: {
            slug: true,
            updatedAt: true,
            organization: { select: { slug: true } },
        },
    });

    const eventPages: MetadataRoute.Sitemap = events
        .filter(e => e.organization?.slug && e.slug)
        .map(e => ({
            url: `${APP_URL}/events/${e.organization!.slug}/${e.slug}`,
            lastModified: e.updatedAt,
            changeFrequency: 'daily' as const,
            priority: 0.9,
        }));

    // ── Province pages (all known) ────────────────────────────────────────────
    const provincePages: MetadataRoute.Sitemap = CITIES_BY_PROVINCE.map(({ province }) => ({
        url: `${APP_URL}/events-in/${toSlug(province)}`,
        lastModified: now,
        changeFrequency: 'daily' as const,
        priority: 0.8,
    }));

    // ── Known city pages ──────────────────────────────────────────────────────
    const knownCityPages: MetadataRoute.Sitemap = CITIES_BY_PROVINCE.flatMap(({ province, cities }) =>
        cities.map(city => ({
            url: `${APP_URL}/events-in/${toSlug(province)}/${toSlug(city)}`,
            lastModified: now,
            changeFrequency: 'hourly' as const,
            priority: 0.75,
        }))
    );

    // ── Custom cities from DB not in the pre-populated list ───────────────────
    const knownCitySlugs = new Set(
        CITIES_BY_PROVINCE.flatMap(g => g.cities.map(c => toSlug(c)))
    );

    const dbLocations = await prisma.location.findMany({
        where: { city: { not: '' }, province: { not: '' } },
        select: { city: true, province: true },
        distinct: ['city', 'province'],
    });

    const customCityPages: MetadataRoute.Sitemap = dbLocations
        .filter(loc => loc.city && loc.province && !knownCitySlugs.has(toSlug(loc.city)))
        .map(loc => ({
            url: `${APP_URL}/events-in/${toSlug(loc.province!)}/${toSlug(loc.city!)}`,
            lastModified: now,
            changeFrequency: 'hourly' as const,
            priority: 0.65,
        }));

    return [
        ...staticPages,
        ...eventPages,
        ...provincePages,
        ...knownCityPages,
        ...customCityPages,
    ];
}
