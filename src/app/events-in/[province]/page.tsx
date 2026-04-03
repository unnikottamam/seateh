import { type Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Ticket, ChevronRight, ArrowRight } from 'lucide-react';
import prisma from '@/lib/prisma';
import Footer from '@/components/Footer';
import EventCard from '@/components/EventCard';
import { AnimateIn, StaggerIn, StaggerItem, fadeUpVariants, slideLeftVariants } from '@/components/ui/AnimateIn';
import PublicHeader from '@/components/PublicHeader';
import {
    CITIES_BY_PROVINCE,
    PROVINCE_ABBREVIATIONS,
    toSlug,
    provinceFromSlug,
    isKnownProvince,
    resolveProvinceSlug,
    getCitiesInProvince,
} from '@/lib/locationSeo';

export const revalidate = 3600;
export const dynamicParams = true;

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

interface Props {
    params: { province: string };
}

export async function generateStaticParams() {
    return CITIES_BY_PROVINCE.map(({ province }) => ({
        province: toSlug(province),
    }));
}

async function getProvinceEvents(province: string) {
    return prisma.event.findMany({
        where: {
            status: 'PUBLISHED',
            deletedAt: null,
            startDate: { gte: new Date() },
            location: {
                province: { equals: province, mode: 'insensitive' },
            },
        },
        select: {
            id: true,
            name: true,
            slug: true,
            startDate: true,
            timezone: true,
            image: true,
            organization: { select: { name: true, slug: true } },
            location: { select: { name: true, city: true } },
        },
        orderBy: { startDate: 'asc' },
        take: 60,
    });
}

async function getCitiesWithEventCounts(province: string): Promise<Record<string, number>> {
    const grouped = await prisma.event.groupBy({
        by: ['locationId'],
        where: {
            status: 'PUBLISHED',
            deletedAt: null,
            startDate: { gte: new Date() },
            location: { province: { equals: province, mode: 'insensitive' } },
            locationId: { not: null },
        },
        _count: { id: true },
    });

    const locationIds = grouped.map(o => o.locationId!);
    const locations = await prisma.location.findMany({
        where: { id: { in: locationIds } },
        select: { id: true, city: true },
    });

    const idToCity = new Map(locations.map(l => [l.id, l.city]));
    const counts: Record<string, number> = {};
    for (const o of grouped) {
        const city = idToCity.get(o.locationId!);
        if (city) counts[city] = (counts[city] || 0) + o._count.id;
    }
    return counts;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const province = provinceFromSlug(params.province);
    const abbr = PROVINCE_ABBREVIATIONS[province] ?? province;
    const events = await getProvinceEvents(province);
    const count = events.length;
    const year = new Date().getFullYear();

    const title = `Events in ${province}, Canada ${year} | SeatEh`;
    const description = count > 0
        ? `${count} upcoming event${count !== 1 ? 's' : ''} across ${province}. Find concerts, sports, theatre, and live entertainment in ${abbr} — book instantly on SeatEh.`
        : `Find upcoming events across ${province}, Canada on SeatEh. Concerts, sports, theatre, and more. Book tickets online with no hidden fees.`;

    const canonical = `${APP_URL}/events-in/${params.province}`;

    return {
        title,
        description,
        keywords: [
            `events in ${province}`,
            `${province} events ${year}`,
            `${abbr} events`,
            `${province} tickets`,
            `${province} concerts`,
            `live events ${province}`,
            `things to do in ${province}`,
            `${province} entertainment`,
        ],
        alternates: { canonical },
        openGraph: {
            title,
            description,
            url: canonical,
            siteName: 'SeatEh',
            type: 'website',
            locale: 'en_CA',
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
        },
        robots: {
            index: true,
            follow: true,
            googleBot: { index: true, follow: true },
        },
    };
}

export default async function ProvinceEventsPage({ params }: Props) {
    const province = provinceFromSlug(params.province);
    const abbr = PROVINCE_ABBREVIATIONS[province] ?? province;

    const resolvedSlug = resolveProvinceSlug(params.province);
    if (resolvedSlug !== params.province) redirect(`/events-in/${resolvedSlug}`);
    if (!isKnownProvince(params.province)) notFound();

    const [events, cityCounts] = await Promise.all([
        getProvinceEvents(province),
        getCitiesWithEventCounts(province),
    ]);

    const cities = getCitiesInProvince(province);
    const year = new Date().getFullYear();
    const canonical = `${APP_URL}/events-in/${params.province}`;

    const faqs = [
        {
            q: `What events are happening in ${province} this ${year}?`,
            a: `SeatEh lists ${events.length > 0 ? `${events.length} upcoming event${events.length !== 1 ? 's' : ''}` : 'upcoming events'} across ${province}. Browse concerts, sports, theatre, and live entertainment by city above.`,
        },
        {
            q: `How do I find events near me in ${province}?`,
            a: `Select your city from the grid above to see events in your area. SeatEh covers ${cities.length} cities across ${province}, from ${cities[0]} to ${cities[cities.length - 1]}.`,
        },
        {
            q: `How do I buy tickets for ${province} events on SeatEh?`,
            a: `Browse events in your city, choose your seats or ticket type, and complete checkout securely online. Tickets are delivered to your email immediately — no printing required.`,
        },
        {
            q: `Can I list my ${province} event on SeatEh?`,
            a: `Yes — event organizers across ${province} can sign up, create an event, and start selling tickets on SeatEh in minutes. Transparent pricing, no hidden fees, and support for both seated and general-admission formats.`,
        },
    ];

    const faqJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map(({ q, a }) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
        })),
    };

    const breadcrumbJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: APP_URL },
            { '@type': 'ListItem', position: 2, name: 'Events', item: `${APP_URL}/events` },
            { '@type': 'ListItem', position: 3, name: `Events in ${province}`, item: canonical },
        ],
    };

    const eventListJsonLd = events.length > 0 ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Upcoming Events in ${province}, Canada`,
        url: canonical,
        numberOfItems: events.length,
        itemListElement: events.map((event, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
                '@type': 'Event',
                name: event.name,
                startDate: new Date(event.startDate).toISOString(),
                eventStatus: 'https://schema.org/EventScheduled',
                url: `${APP_URL}/events/${event.organization?.slug}/${event.slug}`,
                location: {
                    '@type': 'Place',
                    name: event.location?.name ?? province,
                    address: {
                        '@type': 'PostalAddress',
                        addressLocality: (event.location as any)?.city ?? '',
                        addressRegion: abbr,
                        addressCountry: 'CA',
                    },
                },
            },
        })),
    } : null;

    return (
        <div className="min-h-screen bg-pub-bg text-pub-hi flex flex-col">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
            />
            {eventListJsonLd && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(eventListJsonLd) }}
                />
            )}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />

            <PublicHeader />

            <header className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/60 via-pub-bg to-pub-bg" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.15)_0%,_transparent_60%)]" />
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

                <div className="relative max-w-6xl mx-auto px-6 py-10 sm:py-14">
                    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs mb-6">
                        <Link href="/" className="text-pub-dim hover:text-pub-txt transition-colors">Home</Link>
                        <ChevronRight size={12} className="text-pub-dim" />
                        <Link href="/events" className="text-pub-txt hover:text-pub-hi transition-colors">Events</Link>
                        <ChevronRight size={12} className="text-pub-dim" />
                        <span className="text-emerald-400 font-bold">{province}</span>
                    </nav>

                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex items-center gap-2 mb-5">
                            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                <MapPin size={11} className="text-emerald-500" />
                                <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">Canada</span>
                            </div>
                        </div>

                        <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-pub-hi leading-[0.9] mb-4">
                            Events in<br />
                            <span className="text-emerald-400">{province}</span>
                        </h1>
                        <p className="text-pub-txt text-base sm:text-lg max-w-xl mb-6 leading-relaxed">
                            Browse live events across {province}, Canada — from {cities[0]} to {cities[cities.length - 1]}.
                            Find your city and book tickets instantly.
                        </p>
                        <div className="flex items-center gap-2 text-sm text-pub-sub">
                            <Ticket size={14} className="text-emerald-500" />
                            <span>{events.length} upcoming event{events.length !== 1 ? 's' : ''} across {province}</span>
                        </div>
                    </AnimateIn>
                </div>
            </header>

            <main className="px-6 py-10 lg:py-16">
                <div className="max-w-6xl mx-auto space-y-16">

                    <section aria-label={`Cities in ${province}`}>
                        <AnimateIn variants={slideLeftVariants}>
                            <h2 className="text-2xl font-black text-pub-hi tracking-tight mb-2">
                                Browse by City
                            </h2>
                            <p className="text-pub-sub text-sm mb-6">
                                Select a city to see upcoming events near you.
                            </p>
                        </AnimateIn>
                        <StaggerIn className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" stagger={0.04} delayStart={0.1}>
                            {cities.map(city => {
                                const count = cityCounts[city] ?? 0;
                                return (
                                    <StaggerItem key={city}>
                                        <Link
                                            href={`/events-in/${params.province}/${toSlug(city)}`}
                                            className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-pub-edge bg-pub-panel/40 hover:border-emerald-500/40 hover:bg-pub-panel/70 transition-all group"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <MapPin size={13} className="text-pub-dim group-hover:text-emerald-500 transition-colors shrink-0" />
                                                <span className="text-sm font-bold text-gray-300 group-hover:text-pub-hi transition-colors truncate">
                                                    {city}
                                                </span>
                                            </div>
                                            {count > 0 && (
                                                <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full shrink-0">
                                                    {count}
                                                </span>
                                            )}
                                        </Link>
                                    </StaggerItem>
                                );
                            })}
                        </StaggerIn>
                    </section>

                    <section aria-label={`Upcoming events in ${province}`}>
                        <AnimateIn variants={slideLeftVariants}>
                            <h2 className="text-2xl font-black text-pub-hi tracking-tight mb-6">
                                Upcoming Events in {abbr}
                            </h2>
                        </AnimateIn>
                        {events.length > 0 ? (
                            <StaggerIn className="flex flex-col gap-4" stagger={0.06} delayStart={0.05}>
                                {events.map(event => {
                                    const orgSlug = event.organization?.slug;
                                    if (!orgSlug) return null;
                                    return (
                                        <StaggerItem key={event.id}>
                                            <EventCard
                                                href={`/events/${orgSlug}/${event.slug}`}
                                                event={event}
                                                orgName={event.organization?.name ?? undefined}
                                                dateFormat="short"
                                            />
                                        </StaggerItem>
                                    );
                                })}
                            </StaggerIn>
                        ) : (
                            <AnimateIn variants={fadeUpVariants}>
                                <div className="text-center py-16 border border-pub-edge rounded-2xl bg-pub-panel/20">
                                    <p className="text-pub-sub text-sm mb-4">
                                        No upcoming events listed in {province} right now — check back soon.
                                    </p>
                                    <Link
                                        href="/events"
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black transition-colors"
                                    >
                                        Browse All Events <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </AnimateIn>
                        )}
                    </section>

                    <section aria-label="Frequently asked questions">
                        <AnimateIn variants={slideLeftVariants}>
                            <h2 className="text-2xl font-black text-pub-hi tracking-tight mb-6">
                                Frequently Asked Questions
                            </h2>
                        </AnimateIn>
                        <StaggerIn className="space-y-3" stagger={0.07} delayStart={0.05}>
                            {faqs.map(({ q, a }) => (
                                <StaggerItem key={q}>
                                    <details className="group border border-pub-edge rounded-xl bg-pub-panel/40 overflow-hidden">
                                        <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none">
                                            <span className="text-sm font-bold text-pub-hi">{q}</span>
                                            <ChevronRight size={16} className="text-pub-sub group-open:rotate-90 transition-transform shrink-0" />
                                        </summary>
                                        <p className="px-5 pb-4 text-sm text-pub-txt leading-relaxed">{a}</p>
                                    </details>
                                </StaggerItem>
                            ))}
                        </StaggerIn>
                    </section>

                    <section className="border-t border-pub-edge/60 pt-10">
                        <h2 className="text-lg font-black text-pub-hi mb-3">
                            Events &amp; Tickets Across {province}
                        </h2>
                        <p className="text-pub-sub text-sm leading-relaxed max-w-3xl">
                            SeatEh is Canada&apos;s trusted event ticketing platform serving {province} and beyond.
                            Find and book tickets for concerts, sports games, theatre, festivals, community events,
                            and live entertainment across {province} — from major cities like {cities[0]} and {cities[1]}
                            to communities throughout {abbr}. Secure your seats online in seconds, with transparent pricing
                            and no hidden fees.{' '}
                            <Link href="/" className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2">
                                List your {province} event on SeatEh
                            </Link>{' '}
                            and connect with fans across the province in {year}.
                        </p>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
