import { type Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { Loader2, ShieldCheck, LayoutGrid, Ticket, BarChart3, ChevronRight, ArrowRight, Lock } from 'lucide-react';
import LoginClient from './LoginClient';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

export const metadata: Metadata = {
    title: 'Sign In — SeatEh Dashboard',
    description: 'Sign in to your SeatEh account to manage events, track real-time ticket sales, handle orders, and access your full admin dashboard.',
    keywords: [
        'SeatEh login',
        'event organizer sign in',
        'event management dashboard',
        'ticket sales dashboard',
        'SeatEh organization account',
    ],
    alternates: { canonical: `${APP_URL}/login` },
    openGraph: {
        title: 'Sign In — SeatEh Dashboard',
        description: 'Access your SeatEh dashboard to manage events, track ticket sales, and handle orders in real time.',
        type: 'website',
        siteName: 'SeatEh',
        locale: 'en_CA',
        url: `${APP_URL}/login`,
    },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

const loginJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Sign In — SeatEh',
    description: 'Sign in to your SeatEh account to manage events and ticket sales.',
    url: `${APP_URL}/login`,
    isPartOf: { '@type': 'WebSite', name: 'SeatEh', url: APP_URL },
    breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: APP_URL },
            { '@type': 'ListItem', position: 2, name: 'Sign In', item: `${APP_URL}/login` },
        ],
    },
};

const dashboardFeatures = [
    {
        icon: LayoutGrid,
        label: 'Event & seat management',
        desc: 'Create events, design venue maps, manage seat availability in real time.',
    },
    {
        icon: Ticket,
        label: 'Live ticket sales',
        desc: 'Track orders, resend confirmations, and view sales performance at a glance.',
    },
    {
        icon: BarChart3,
        label: 'Reports & exports',
        desc: 'Download order reports and PDF tickets. Full visibility into your revenue.',
    },
];

const securityFeatures = [
    'Two-factor authentication (2FA OTP)',
    'Encrypted organization credentials',
    'Secure payment processing & fraud protection',
    'Role-based admin access control',
];

export default function LoginPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(loginJsonLd) }}
            />

            <div className="min-h-screen bg-[#060606] text-white flex flex-col">

                {/* Nav */}
                <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#060606]/80 backdrop-blur-xl">
                    <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                        <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <Link
                            href="/register"
                            className="text-sm font-bold px-4 py-2 bg-emerald-500 text-black rounded-xl hover:bg-emerald-400 transition-colors"
                        >
                            Get Started
                        </Link>
                    </div>
                </nav>

                {/* Breadcrumb */}
                <div className="max-w-6xl mx-auto px-6 pt-5">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Link href="/" className="hover:text-gray-400 transition-colors">Home</Link>
                        <ChevronRight size={12} />
                        <span className="text-emerald-400">Sign In</span>
                    </nav>
                </div>

                {/* Background */}
                <div className="fixed inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.08),transparent)]" />
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:60px_60px]" />
                </div>

                <main className="relative flex-1 max-w-6xl mx-auto w-full px-6 py-10 lg:py-16">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">

                        {/* ── Left: context sidebar (below form on mobile) ── */}
                        <div className="order-2 lg:order-1 space-y-10">

                            {/* Welcome copy */}
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-3">Your event dashboard</p>
                                <h1 className="text-4xl sm:text-5xl font-black tracking-tighter leading-[0.9] mb-4">
                                    Your events,<br />
                                    <span className="text-emerald-400">all in one place.</span>
                                </h1>
                                <p className="text-gray-400 text-base leading-relaxed">
                                    Sign in to access your SeatEh dashboard — manage events, track live ticket sales,
                                    handle orders, and keep your organization running smoothly.
                                </p>
                            </div>

                            {/* Dashboard features */}
                            <div className="space-y-4">
                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-500">What&apos;s waiting for you</p>
                                {dashboardFeatures.map(({ icon: Icon, label, desc }) => (
                                    <div key={label} className="flex items-start gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                                            <Icon size={14} className="text-emerald-400" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-white leading-none mb-0.5">{label}</p>
                                            <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Security */}
                            <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <Lock size={13} className="text-emerald-500" />
                                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-400">Security features</p>
                                </div>
                                <ul className="space-y-2">
                                    {securityFeatures.map(f => (
                                        <li key={f} className="flex items-center gap-2 text-xs text-gray-400">
                                            <ShieldCheck size={12} className="text-emerald-500 shrink-0" />
                                            {f}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* New org CTA */}
                            <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-5">
                                <p className="text-sm font-black text-white mb-1">New to SeatEh?</p>
                                <p className="text-xs text-gray-500 leading-relaxed mb-4">
                                    Create a free account and start selling event tickets online in minutes —
                                    no setup fees, no contracts, no experience needed.
                                </p>
                                <Link
                                    href="/register"
                                    className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-400 hover:text-emerald-300 transition-colors"
                                >
                                    Register your organization <ArrowRight size={12} />
                                </Link>
                            </div>
                        </div>

                        {/* ── Right: login form (top on mobile) ─────────── */}
                        <div className="order-1 lg:order-2 lg:sticky lg:top-24 lg:self-start">
                            <Suspense fallback={
                                <div className="flex items-center justify-center py-20">
                                    <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                                </div>
                            }>
                                <LoginClient />
                            </Suspense>

                            <p className="text-center text-xs text-gray-600 mt-6 leading-relaxed">
                                Forgot your password?{' '}
                                <Link href="/forgot-password" className="text-emerald-400 hover:text-emerald-300 transition-colors">
                                    Reset it here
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
                            <Link href="/register" className="hover:text-gray-400 transition-colors">Register</Link>
                            <span>© {new Date().getFullYear()} SeatEh · Canada&apos;s Event Ticketing Platform</span>
                        </div>
                    </div>
                </footer>

            </div>
        </>
    );
}
