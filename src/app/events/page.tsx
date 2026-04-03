import prisma from '@/lib/prisma';
import Link from 'next/link';
import { Ticket, MapPin, CalendarDays, ArrowRight, Building2, Star, Zap } from 'lucide-react';
import Footer from '@/components/Footer';
import PublicHeader from '@/components/PublicHeader';
import EventCard from '@/components/EventCard';
import EventsEmptyState from '@/components/EventsEmptyState';
import { AnimateIn, StaggerIn, StaggerItem, fadeUpVariants, slideLeftVariants, slideRightVariants, scaleInVariants } from '@/components/ui/AnimateIn';
import { type Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'All Upcoming Events | SeatEh — Live Events & Tickets in Canada',
    description: 'Discover and book tickets for live events across Canada. Concerts, theatre, sports, festivals, and more — find your next experience on SeatEh.',
    keywords: [
        'events Canada', 'live events', 'buy tickets online', 'concerts Canada', 'theatre tickets',
        'sports tickets', 'festivals Canada', 'upcoming events', 'event tickets', 'SeatEh events',
        'book tickets', 'live shows', 'entertainment Canada', 'event booking platform',
    ],
    openGraph: {
        title: 'All Upcoming Events | SeatEh',
        description: 'Discover and book tickets for live events across Canada. Concerts, theatre, sports, festivals, and more.',
        type: 'website',
        url: '/events',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'All Upcoming Events | SeatEh',
        description: 'Discover and book tickets for live events across Canada.',
    },
    alternates: {
        canonical: '/events',
    },
};

const PLATFORM_STATS = [
    { icon: Ticket, label: 'Events Listed', value: '500+' },
    { icon: MapPin, label: 'Cities', value: '50+' },
    { icon: Building2, label: 'Organizers', value: '200+' },
    { icon: Star, label: 'Tickets Sold', value: '10,000+' },
];

const CATEGORIES = [
    { label: 'Concerts & Music', emoji: '🎵' },
    { label: 'Theatre & Arts', emoji: '🎭' },
    { label: 'Sports & Fitness', emoji: '🏆' },
    { label: 'Festivals', emoji: '🎉' },
    { label: 'Comedy', emoji: '😂' },
    { label: 'Conferences', emoji: '🎤' },
    { label: 'Family & Kids', emoji: '👨‍👩‍👧' },
    { label: 'Food & Drink', emoji: '🍷' },
];

const WHY_ITEMS = [
    {
        icon: Zap,
        title: 'Instant Confirmation',
        body: 'Get your tickets and QR codes by email the moment you book — no waiting, no uncertainty.',
    },
    {
        icon: MapPin,
        title: 'Interactive Seat Maps',
        body: 'Browse the venue layout and pick your exact seat before you commit to the purchase.',
    },
    {
        icon: Ticket,
        title: 'Flat, Honest Fees',
        body: 'Just $0.85 per seated ticket or $0.75 per general admission — no hidden surprises at checkout.',
    },
    {
        icon: Star,
        title: 'Support Local Organizers',
        body: 'Every ticket sale goes directly to independent Canadian event organizers powering live culture.',
    },
];

export default async function EventsPage() {
    const events = await prisma.event.findMany({
        where: { startDate: { gte: new Date() }, status: 'PUBLISHED' },
        include: {
            organization: { select: { name: true, slug: true } },
            location: { select: { name: true } },
        },
        orderBy: { startDate: 'asc' },
        take: 60,
    });

    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebPage',
                name: 'All Upcoming Events | SeatEh',
                description: 'Discover and book tickets for live events across Canada.',
                url: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/events`,
                breadcrumb: {
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Home', item: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/` },
                        { '@type': 'ListItem', position: 2, name: 'Events', item: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/events` },
                    ],
                },
            },
            ...(events.length > 0
                ? [{
                    '@type': 'ItemList',
                    name: 'Upcoming Events',
                    numberOfItems: events.length,
                    itemListElement: events.slice(0, 20).map((event, i) => ({
                        '@type': 'ListItem',
                        position: i + 1,
                        item: {
                            '@type': 'Event',
                            name: event.name,
                            startDate: event.startDate.toISOString(),
                            url: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/events/${event.organization?.slug}/${event.slug}`,
                            location: event.location?.name
                                ? { '@type': 'Place', name: event.location.name }
                                : undefined,
                            organizer: event.organization?.name
                                ? { '@type': 'Organization', name: event.organization.name }
                                : undefined,
                        },
                    })),
                }]
                : []),
        ],
    };

    return (
        <div className="min-h-screen bg-pub-bg text-pub-hi">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <PublicHeader />

            {/* Hero */}
            <header className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/60 via-pub-bg to-pub-bg" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.15)_0%,_transparent_60%)]" />
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

                <div className="relative max-w-6xl mx-auto px-6 py-12 sm:py-20">
                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex items-center gap-2 mb-6">
                            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">Live Now</span>
                            </div>
                        </div>

                        <h1 className="text-5xl sm:text-7xl font-black tracking-tighter text-pub-hi mb-5 leading-[0.9]">
                            Upcoming<br />
                            <span className="bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">Events</span>
                        </h1>

                        <p className="text-pub-txt text-lg max-w-2xl leading-relaxed mb-8">
                            Concerts, theatre, sports, festivals — discover what&apos;s happening near you and secure your seats in minutes. Straightforward booking, honest fees, no surprises.
                        </p>

                        {/* Stat pills */}
                        <div className="flex flex-wrap gap-3 mb-8">
                            {PLATFORM_STATS.map(({ icon: Icon, label, value }) => (
                                <div key={label} className="flex items-center gap-2 px-4 py-2 bg-pub-panel border border-pub-edge rounded-full text-sm">
                                    <Icon size={13} className="text-emerald-500 shrink-0" />
                                    <span className="font-black text-pub-hi">{value}</span>
                                    <span className="text-pub-sub">{label}</span>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center gap-3 text-sm text-pub-sub">
                            <Ticket size={14} className="text-emerald-500" />
                            <span>
                                <span className="text-pub-hi font-black">{events.length}</span>
                                {' '}upcoming event{events.length !== 1 ? 's' : ''} available right now
                            </span>
                        </div>
                    </AnimateIn>
                </div>
            </header>

            {/* Category pills */}
            <section aria-label="Event categories" className="border-y border-pub-edge bg-pub-panel/40">
                <div className="max-w-6xl mx-auto px-6 py-4">
                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex flex-wrap gap-2 items-center">
                            <span className="text-xs font-black uppercase tracking-widest text-pub-dim mr-1">Browse:</span>
                            {CATEGORIES.map(({ label, emoji }) => (
                                <span
                                    key={label}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-pub-ink border border-pub-edge rounded-full text-xs font-semibold text-pub-sub hover:text-pub-hi hover:border-emerald-500/40 transition-colors cursor-default"
                                >
                                    <span>{emoji}</span> {label}
                                </span>
                            ))}
                        </div>
                    </AnimateIn>
                </div>
            </section>

            {/* Events listing */}
            <main className="px-6 py-10 lg:py-14" id="events-list">
                <div className="max-w-6xl mx-auto">
                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex items-center gap-4 mb-6">
                            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-pub-sub">All Upcoming Events</h2>
                            <div className="flex-1 h-px bg-pub-edge" />
                            <span className="text-xs text-pub-dim">{events.length} result{events.length !== 1 ? 's' : ''}</span>
                        </div>
                    </AnimateIn>

                    {events.length > 0 ? (
                        <StaggerIn className="flex flex-col gap-4" stagger={0.06} delayStart={0.05}>
                            {events.map((event) => {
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
                            <EventsEmptyState
                                title="No Upcoming Events"
                                description="Check back soon — new events are added regularly."
                            />
                        </AnimateIn>
                    )}
                </div>
            </main>

            {/* CTA for organizers */}
            <section aria-label="List your event" className="px-6 py-16 border-t border-pub-edge bg-gradient-to-b from-pub-bg to-emerald-950/20">
                <div className="max-w-4xl mx-auto">
                    <AnimateIn variants={scaleInVariants}>
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900/40 to-pub-panel border border-emerald-500/20 p-10 sm:p-14 text-center">
                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(16,185,129,0.1)_0%,_transparent_70%)]" />
                            <div className="relative">
                                <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full mb-6">
                                    <Building2 size={12} className="text-emerald-400" />
                                    <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">For Organizers</span>
                                </div>
                                <h2 className="text-3xl sm:text-5xl font-black tracking-tighter text-pub-hi mb-4 leading-tight">
                                    Hosting an event?<br />
                                    <span className="bg-gradient-to-r from-emerald-400 to-emerald-500 bg-clip-text text-transparent">List it on SeatEh.</span>
                                </h2>
                                <p className="text-pub-txt text-base max-w-xl mx-auto mb-8 leading-relaxed">
                                    Sell seated or general admission tickets in minutes. Set up your venue map, go live, and get paid — with flat transparent fees and no lock-in contracts.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                    <Link
                                        href="/register"
                                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-sm rounded-xl transition-colors shadow-lg shadow-emerald-500/20"
                                    >
                                        Start for Free <ArrowRight size={14} />
                                    </Link>
                                    <Link
                                        href="/pricing"
                                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-pub-panel hover:bg-pub-ink border border-pub-edge text-pub-hi font-black uppercase tracking-widest text-sm rounded-xl transition-colors"
                                    >
                                        See Pricing
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </AnimateIn>
                </div>
            </section>

            {/* Why SeatEh */}
            <section aria-label="Why book on SeatEh" className="px-6 py-16 border-t border-pub-edge">
                <div className="max-w-6xl mx-auto">
                    <AnimateIn variants={fadeUpVariants}>
                        <div className="flex items-center gap-4 mb-10">
                            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-pub-sub whitespace-nowrap">Why SeatEh</h2>
                            <div className="flex-1 h-px bg-pub-edge" />
                        </div>
                    </AnimateIn>

                    <StaggerIn className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" stagger={0.08} delayStart={0.05}>
                        {WHY_ITEMS.map(({ icon: Icon, title, body }) => (
                            <StaggerItem key={title}>
                                <div className="p-6 rounded-2xl bg-pub-panel border border-pub-edge hover:border-emerald-500/30 transition-colors h-full flex flex-col gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                        <Icon size={18} className="text-emerald-400" />
                                    </div>
                                    <h3 className="font-black text-pub-hi text-base">{title}</h3>
                                    <p className="text-pub-sub text-sm leading-relaxed">{body}</p>
                                </div>
                            </StaggerItem>
                        ))}
                    </StaggerIn>
                </div>
            </section>

            {/* SEO text block */}
            <section aria-label="About SeatEh events" className="px-6 py-16 border-t border-pub-edge bg-pub-panel/20">
                <div className="max-w-4xl mx-auto">
                    <AnimateIn variants={slideLeftVariants}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div>
                                <h2 className="text-xl font-black text-pub-hi mb-3 tracking-tight">
                                    Canada&apos;s Ticketing Platform for Independent Events
                                </h2>
                                <p className="text-pub-sub text-sm leading-relaxed mb-4">
                                    SeatEh is built for Canadian event organizers and their audiences. Whether you&apos;re running a sold-out concert hall, a community theatre, or a weekend festival, we give you the tools to sell tickets with a seating map or general admission — without the complexity of enterprise ticketing software.
                                </p>
                                <p className="text-pub-sub text-sm leading-relaxed">
                                    Attendees get a clean, fast booking experience with real-time seat availability, instant email confirmations, and QR-code entry tickets. Organizers get a transparent flat-fee model, a full admin dashboard, and direct payouts via Stripe, PayPal, or Square.
                                </p>
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-pub-hi mb-3 tracking-tight">
                                    Find Events Near You
                                </h2>
                                <p className="text-pub-sub text-sm leading-relaxed mb-4">
                                    From Halifax to Vancouver, SeatEh lists live events happening in cities across Canada. Use our province and city pages to discover what&apos;s on in your area — or browse all upcoming events above to see the full picture.
                                </p>
                                <p className="text-pub-sub text-sm leading-relaxed mb-5">
                                    All events are submitted by verified organizers, kept up to date, and only displayed when tickets are actively on sale. If an event sells out or is cancelled, it comes down automatically.
                                </p>
                                <div className="flex items-center gap-3 flex-wrap">
                                    <Link href="/pricing" className="text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1">
                                        View Pricing <ArrowRight size={12} />
                                    </Link>
                                    <span className="text-pub-edge">·</span>
                                    <Link href="/register" className="text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1">
                                        List Your Event <ArrowRight size={12} />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </AnimateIn>
                </div>
            </section>

            <Footer />
        </div>
    );
}
