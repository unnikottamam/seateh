import { type Metadata } from 'next';
import Link from 'next/link';
import { Check, LayoutGrid, Ticket, ArrowRight, Building2, ChevronRight } from 'lucide-react';
import RegisterForm from './RegisterForm';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

export const metadata: Metadata = {
    title: 'Get Started — Start Selling Event Tickets Online | SeatEh',
    description: 'Create your free SeatEh account and sell event tickets online in minutes. Get a branded event page, interactive seat maps, flexible payment gateways, and a full admin dashboard — all in one platform. For anyone hosting events in Canada.',
    keywords: [
        'register event organizer Canada',
        'sell tickets online Canada',
        'create event ticketing account',
        'event management platform signup',
        'online ticket sales platform',
        'theatre ticketing registration',
        'concert ticket platform Canada',
        'event organizer account',
        'start selling event tickets',
        'general admission ticketing',
    ],
    alternates: { canonical: `${APP_URL}/register` },
    openGraph: {
        title: 'Get Started on SeatEh — Sell Event Tickets Online',
        description: 'Get your branded event page, interactive seat maps, and flexible payment checkout. Start selling tickets for concerts, theatre, sports, festivals, community events, and more — no hidden fees.',
        type: 'website',
        siteName: 'SeatEh',
        locale: 'en_CA',
        url: `${APP_URL}/register`,
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Get Started on SeatEh — Start Selling Event Tickets',
        description: 'Create your account and sell event tickets online in minutes. Interactive seat maps, flexible payment checkout, PDF tickets — all included.',
    },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

const registrationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Get Started — SeatEh',
    description: 'Create your SeatEh account to sell event tickets online with interactive seat selection or general-admission ticketing.',
    url: `${APP_URL}/register`,
    isPartOf: { '@type': 'WebSite', name: 'SeatEh', url: APP_URL },
    breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: APP_URL },
            { '@type': 'ListItem', position: 2, name: 'Register', item: `${APP_URL}/register` },
        ],
    },
};

const whatYouGet = [
    { label: 'Branded event page', detail: 'seateh.com/events/your-org — shareable and always live' },
    { label: 'Interactive seat map designer', detail: 'Build your venue layout with sections and pricing tiers' },
    { label: 'General admission ticket sales', detail: 'Multiple ticket types, quantity caps, no seat map needed' },
    { label: 'Flexible payment gateway support', detail: 'Stripe, PayPal, Square & other major processors — secure checkout, instant payouts, fraud protection' },
    { label: 'PDF tickets with QR codes', detail: 'Auto-delivered to attendees by email after purchase' },
    { label: 'Full admin dashboard', detail: 'Manage orders, seats, reservations, and reports' },
];

const nextSteps = [
    { step: '01', title: 'Verify your email', desc: "We'll send a verification link to confirm your organization email." },
    { step: '02', title: 'Create your first event', desc: 'Choose seated or ticket-only, set pricing, and publish in minutes.' },
    { step: '03', title: 'Share & start selling', desc: 'Share your branded event page and watch tickets sell in real time.' },
];

const orgTypes = [
    'Theatres', 'Concert Venues', 'Sports Clubs', 'Schools', 'Churches',
    'Festivals', 'Conferences', 'Charities', 'Community Groups', 'Studios',
];

export default function RegisterPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(registrationJsonLd) }}
            />

            <div className="min-h-screen bg-[#060606] text-white flex flex-col">

                {/* Nav */}
                <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#060606]/80 backdrop-blur-xl">
                    <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                        <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <div className="flex items-center gap-3">
                            <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2">
                                Sign In
                            </Link>
                        </div>
                    </div>
                </nav>

                {/* Breadcrumb */}
                <div className="max-w-6xl mx-auto px-6 pt-5">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Link href="/" className="hover:text-gray-400 transition-colors">Home</Link>
                        <ChevronRight size={12} />
                        <span className="text-emerald-400">Register</span>
                    </nav>
                </div>

                {/* Background */}
                <div className="fixed inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.08),transparent)]" />
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:60px_60px]" />
                </div>

                <main className="relative flex-1 max-w-6xl mx-auto w-full px-6 py-10 lg:py-16">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">

                        {/* ── Left: value proposition (below form on mobile) ─── */}
                        <div className="order-2 lg:order-1 space-y-10">

                            {/* Headline */}
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-3">For anyone hosting events</p>
                                <h1 className="text-4xl sm:text-5xl font-black tracking-tighter leading-[0.9] mb-4">
                                    Start selling event<br />
                                    <span className="text-emerald-400">tickets in minutes.</span>
                                </h1>
                                <p className="text-gray-400 text-base leading-relaxed">
                                    SeatEh gives Canadian organizations a complete ticketing platform —
                                    interactive seat selection or general-admission sales, all with no hidden fees
                                    and a full admin dashboard from day one.
                                </p>
                            </div>

                            {/* What you get */}
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-500 mb-4">What&apos;s included</p>
                                <ul className="space-y-3">
                                    {whatYouGet.map(({ label, detail }) => (
                                        <li key={label} className="flex items-start gap-3">
                                            <div className="w-5 h-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                                                <Check size={10} className="text-emerald-500" strokeWidth={3} />
                                            </div>
                                            <div>
                                                <span className="text-sm font-black text-white">{label}</span>
                                                <span className="text-gray-500 text-sm"> — {detail}</span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Event formats */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                                    <LayoutGrid size={16} className="text-emerald-400 mb-2" />
                                    <p className="text-sm font-black text-white leading-tight">Seat Selection</p>
                                    <p className="text-xs text-gray-500 mt-1">Interactive venue map, assigned seats, per-section pricing</p>
                                </div>
                                <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
                                    <Ticket size={16} className="text-violet-400 mb-2" />
                                    <p className="text-sm font-black text-white leading-tight">Ticket-Only</p>
                                    <p className="text-xs text-gray-500 mt-1">General admission, multiple types, quantity caps</p>
                                </div>
                            </div>

                            {/* After you register */}
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-500 mb-4">After you register</p>
                                <div className="space-y-4">
                                    {nextSteps.map(({ step, title, desc }, i) => (
                                        <div key={step} className="flex gap-4">
                                            <div className="flex flex-col items-center shrink-0">
                                                <span className="w-7 h-7 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[9px] font-black text-emerald-400 tabular-nums">{step}</span>
                                                {i < nextSteps.length - 1 && <div className="w-px flex-1 bg-emerald-500/10 my-1 h-4" />}
                                            </div>
                                            <div className="pb-2">
                                                <p className="text-sm font-black text-white">{title}</p>
                                                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Who uses SeatEh */}
                            <div>
                                <div className="flex items-center gap-2 mb-3">
                                    <Building2 size={13} className="text-emerald-500" />
                                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-500">Who hosts events on SeatEh</p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {orgTypes.map(type => (
                                        <span
                                            key={type}
                                            className="text-xs px-2.5 py-1 rounded-full border border-neutral-800 bg-neutral-900/50 text-gray-400 font-medium"
                                        >
                                            {type}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* SEO-rich copy paragraph */}
                            <p className="text-xs text-gray-600 leading-relaxed border-t border-neutral-800/60 pt-6">
                                SeatEh is Canada&apos;s event ticketing platform for anyone hosting live events —
                                from independent artists and community groups to venues, schools, sports clubs,
                                and festivals. Whether you manage a 50-seat show or a 5,000-person event,
                                SeatEh gives you a professional ticketing presence without enterprise costs.
                                Sell tickets with interactive seat selection or general-admission formats —
                                both supported from one simple dashboard.{' '}
                                <Link href="/" className="text-emerald-500 hover:text-emerald-400 underline underline-offset-2">
                                    Learn more about SeatEh
                                </Link>
                                .
                            </p>
                        </div>

                        {/* ── Right: registration form (top on mobile) ────── */}
                        <div className="order-1 lg:order-2 lg:sticky lg:top-24 lg:self-start">
                            <RegisterForm />

                            <p className="text-center text-xs text-gray-600 mt-6 leading-relaxed">
                                By registering, you agree to use SeatEh responsibly.
                                Questions?{' '}
                                <Link href="/" className="text-emerald-400 hover:text-emerald-300 transition-colors">
                                    Contact us
                                </Link>
                                .
                            </p>
                        </div>

                    </div>
                </main>

                {/* Footer */}
                <footer className="relative border-t border-white/5 py-10 px-6 mt-10">
                    <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                        <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-gray-600">
                            <Link href="/events" className="hover:text-gray-400 transition-colors">Browse Events</Link>
                            <Link href="/login" className="hover:text-gray-400 transition-colors">Sign In</Link>
                            <span>© {new Date().getFullYear()} SeatEh · Canada&apos;s Event Ticketing Platform</span>
                        </div>
                        <Link
                            href="/register"
                            className="flex items-center gap-1.5 text-xs font-black text-emerald-400 hover:text-emerald-300 transition-colors"
                        >
                            Get started free <ArrowRight size={12} />
                        </Link>
                    </div>
                </footer>

            </div>
        </>
    );
}
