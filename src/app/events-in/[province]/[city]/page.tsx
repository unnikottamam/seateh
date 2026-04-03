import { type Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Ticket, Calendar, ChevronRight, ArrowRight } from 'lucide-react';
import prisma from '@/lib/prisma';
import Footer from '@/components/Footer';
import EventCard from '@/components/EventCard';
import { AnimateIn, StaggerIn, StaggerItem, fadeUpVariants, slideLeftVariants } from '@/components/ui/AnimateIn';
import PublicHeader from '@/components/PublicHeader';
import {
    CITIES_BY_PROVINCE,
    PROVINCE_ABBREVIATIONS,
    toSlug,
    cityFromSlug,
    provinceFromSlug,
    isKnownCity,
    resolveProvinceSlug,
    getCitiesInProvince,
} from '@/lib/locationSeo';

export const revalidate = 3600;
export const dynamicParams = true;

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

interface Props {
    params: { province: string; city: string };
}

export async function generateStaticParams() {
    return CITIES_BY_PROVINCE.flatMap(({ province, cities }) =>
        cities.map(city => ({
            province: toSlug(province),
            city: toSlug(city),
        }))
    );
}

async function getEvents(city: string, province: string) {
    return prisma.event.findMany({
        where: {
            status: 'PUBLISHED',
            deletedAt: null,
            startDate: { gte: new Date() },
            location: {
                city: { equals: city, mode: 'insensitive' },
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
            location: { select: { name: true } },
        },
        orderBy: { startDate: 'asc' },
        take: 60,
    });
}

async function validateCityOrThrow(provinceSlug: string, citySlug: string, city: string, province: string) {
    const canonicalProvince = resolveProvinceSlug(provinceSlug);
    if (canonicalProvince !== provinceSlug) redirect(`/events-in/${canonicalProvince}/${citySlug}`);
    if (!isKnownCity(canonicalProvince, citySlug)) {
        const locationExists = await prisma.location.findFirst({
            where: {
                city: { equals: city, mode: 'insensitive' },
                province: { equals: province, mode: 'insensitive' },
            },
            select: { id: true },
        });
        if (!locationExists) notFound();
    }
}

async function getVenuesInCity(city: string, province: string) {
    return prisma.location.findMany({
        where: {
            city: { equals: city, mode: 'insensitive' },
            province: { equals: province, mode: 'insensitive' },
        },
        select: { name: true },
        distinct: ['name'],
        take: 8,
    });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const city = cityFromSlug(params.city);
    const province = provinceFromSlug(resolveProvinceSlug(params.province));
    const abbr = PROVINCE_ABBREVIATIONS[province] ?? province;

    await validateCityOrThrow(params.province, params.city, city, province);

    const events = await getEvents(city, province);
    const count = events.length;
    const year = new Date().getFullYear();

    const title = `Events in ${city}, ${abbr} ${year} | SeatEh`;
    const description = count > 0
        ? `${count} upcoming event${count !== 1 ? 's' : ''} in ${city}, ${province}. Book tickets for concerts, sports, theatre, and live entertainment on SeatEh — Canada's trusted ticketing platform.`
        : `Find upcoming events in ${city}, ${province} on SeatEh. Concerts, sports, theatre, and more. Book tickets instantly online.`;

    const canonical = `${APP_URL}/events-in/${params.province}/${params.city}`;

    return {
        title,
        description,
        keywords: [
            `events in ${city}`,
            `${city} events ${year}`,
            `${city} tickets`,
            `${city} concerts`,
            `${city} live events`,
            `things to do in ${city}`,
            `${city} ${province} events`,
            `buy tickets ${city}`,
            `${abbr} events`,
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

export default async function CityEventsPage({ params }: Props) {
    const city = cityFromSlug(params.city);
    const province = provinceFromSlug(resolveProvinceSlug(params.province));
    const abbr = PROVINCE_ABBREVIATIONS[province] ?? province;

    await validateCityOrThrow(params.province, params.city, city, province);

    const [events, venues] = await Promise.all([
        getEvents(city, province),
        getVenuesInCity(city, province),
    ]);
    const nearbyCities = getCitiesInProvince(province)
        .filter(c => c !== city)
        .slice(0, 8);

    const year = new Date().getFullYear();
    const canonical = `${APP_URL}/events-in/${params.province}/${params.city}`;

    const faqs = [
        {
            q: `What events are happening in ${city} this ${year}?`,
            a: `SeatEh lists ${events.length > 0 ? `${events.length} upcoming event${events.length !== 1 ? 's' : ''}` : 'upcoming events'} in ${city}, ${province}. Browse the full list above and book tickets instantly online.`,
        },
        {
            q: `How do I buy tickets for events in ${city}?`,
            a: `Find an event in ${city} on SeatEh, choose your seats or ticket type, and check out securely online. Your tickets are sent directly to your email — no printing required.`,
        },
        {
            q: `Does SeatEh charge hidden fees for ${city} events?`,
            a: `No. SeatEh is built on transparent pricing — the price you see is the price you pay. There are no surprise service fees added at checkout.`,
        },
        {
            q: `How can I list my event in ${city} on SeatEh?`,
            a: `Event organizers in ${city} can sign up on SeatEh, create an event, set ticket types and pricing, and start selling immediately. Both seated and general-admission events are supported.`,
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
            { '@type': 'ListItem', position: 3, name: `Events in ${province}`, item: `${APP_URL}/events-in/${params.province}` },
            { '@type': 'ListItem', position: 4, name: `Events in ${city}`, item: canonical },
        ],
    };

    const eventListJsonLd = events.length > 0 ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Upcoming Events in ${city}, ${abbr}`,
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
                    name: event.location?.name ?? city,
                    address: {
                        '@type': 'PostalAddress',
                        addressLocality: city,
                        addressRegion: abbr,
                        addressCountry: 'CA',
                    },
                },
                organizer: {
                    '@type': 'Organization',
                    name: event.organization?.name ?? 'SeatEh',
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
                        <Link
                            href={`/events-in/${params.province}`}
                            className="text-pub-txt hover:text-pub-hi transition-colors"
                        >
                            {province}
                        </Link>
                        <ChevronRight size={12} className="text-pub-dim" />
                        <span className="text-emerald-400 font-bold">{city}</span>
                    </nav>

                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex items-center gap-2 mb-5">
                            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                <MapPin size={11} className="text-emerald-500" />
                                <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">
                                    {abbr}, Canada
                                </span>
                            </div>
                        </div>

                        <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-pub-hi leading-[0.9] mb-4">
                            Events in<br />
                            <span className="text-emerald-400">{city}</span>
                        </h1>
                        <p className="text-pub-txt text-base sm:text-lg max-w-xl mb-6 leading-relaxed">
                            Discover concerts, sports, theatre, and live entertainment happening in {city}, {abbr}.
                            Book tickets instantly — no hidden fees.
                        </p>
                        <div className="flex items-center gap-2 text-sm text-pub-sub">
                            <Ticket size={14} className="text-emerald-500" />
                            <span>{events.length} upcoming event{events.length !== 1 ? 's' : ''} in {city}</span>
                        </div>
                    </AnimateIn>
                </div>
            </header>

            <main className="px-6 py-10 lg:py-16">
                <div className="max-w-6xl mx-auto space-y-16">

                    <section aria-label={`Upcoming events in ${city}`}>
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
                            <div className="text-center py-20 border border-pub-edge rounded-2xl bg-pub-panel/20">
                                <div className="w-14 h-14 rounded-full bg-pub-edge/60 flex items-center justify-center mx-auto mb-4">
                                    <Calendar size={24} className="text-pub-dim" />
                                </div>
                                <h2 className="text-xl font-black text-pub-hi mb-2">
                                    No Upcoming Events in {city}
                                </h2>
                                <p className="text-pub-sub text-sm max-w-sm mx-auto mb-6">
                                    Nothing listed in {city} right now — check back soon or explore events nearby.
                                </p>
                                <div className="flex items-center justify-center gap-3 flex-wrap">
                                    <Link
                                        href={`/events-in/${params.province}`}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-pub-edge-lt hover:border-emerald-500/40 text-gray-300 hover:text-pub-hi text-sm font-bold transition-all"
                                    >
                                        All {province} Events
                                    </Link>
                                    <Link
                                        href="/events"
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black transition-colors"
                                    >
                                        Browse All Events <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </div>
                        )}
                    </section>

                    {venues.length > 0 && (
                        <section aria-label={`Venues in ${city}`}>
                            <AnimateIn variants={slideLeftVariants}>
                                <h2 className="text-2xl font-black text-pub-hi tracking-tight mb-2">
                                    Venues in <span className="text-emerald-400">{city}</span>
                                </h2>
                                <p className="text-pub-sub text-sm mb-6">
                                    Event spaces and venues hosting live events in {city}.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {venues.map(venue => (
                                        <span
                                            key={venue.name}
                                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-pub-edge bg-pub-panel/40 text-sm text-gray-300"
                                        >
                                            <MapPin size={12} className="text-emerald-500 shrink-0" />
                                            {venue.name}
                                        </span>
                                    ))}
                                </div>
                            </AnimateIn>
                        </section>
                    )}

                    {nearbyCities.length > 0 && (
                        <section aria-label={`Other cities in ${province}`}>
                            <AnimateIn variants={slideLeftVariants}>
                                <h2 className="text-2xl font-black text-pub-hi tracking-tight mb-2">
                                    More Cities in <span className="text-emerald-400">{province}</span>
                                </h2>
                                <p className="text-pub-sub text-sm mb-6">
                                    Find events in other cities across {province}.
                                </p>
                            </AnimateIn>
                            <StaggerIn className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" stagger={0.04} delayStart={0.05}>
                                {nearbyCities.map(nearbyCity => (
                                    <StaggerItem key={nearbyCity}>
                                        <Link
                                            href={`/events-in/${params.province}/${toSlug(nearbyCity)}`}
                                            className="flex items-center gap-2 px-4 py-3 rounded-xl border border-pub-edge bg-pub-panel/40 hover:border-emerald-500/40 hover:bg-pub-panel/70 transition-all group"
                                        >
                                            <MapPin size={13} className="text-pub-dim group-hover:text-emerald-500 transition-colors shrink-0" />
                                            <span className="text-sm font-bold text-gray-300 group-hover:text-pub-hi transition-colors truncate">
                                                {nearbyCity}
                                            </span>
                                        </Link>
                                    </StaggerItem>
                                ))}
                            </StaggerIn>
                        </section>
                    )}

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
                            Live Events &amp; Tickets in {city}, {province}
                        </h2>
                        <p className="text-pub-sub text-sm leading-relaxed max-w-3xl">
                            SeatEh is Canada&apos;s trusted platform for discovering and booking live event tickets
                            in {city} and across {province}. Whether you&apos;re looking for concerts, sports games,
                            theatre performances, community gatherings, or cultural festivals — SeatEh makes it easy
                            to find {year} events in {city}, {abbr} and secure your seats in seconds, with no hidden fees.
                            Are you an event organizer in {city}?{' '}
                            <Link href="/" className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2">
                                List your event on SeatEh
                            </Link>{' '}
                            and reach thousands of local fans looking for things to do in {city} this {year}.
                        </p>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
