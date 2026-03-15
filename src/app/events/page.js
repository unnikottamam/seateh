import Link from 'next/link';
import { Ticket, MapPin, Users, Zap, Shield, BarChart3, ChevronDown, ArrowRight, Check, Star } from 'lucide-react';

export const metadata = {
    title: 'SeatEh — Smarter Ticketing for Live Events',
    description: 'SeatEh is a modern seat-based ticketing platform. Create events, design seating maps, sell tickets, and manage reservations — all in one place.',
    keywords: ['ticketing platform', 'event management', 'seat booking', 'online ticketing', 'live events'],
    openGraph: {
        title: 'SeatEh — Smarter Ticketing for Live Events',
        description: 'Create, manage, and sell tickets for any live event with SeatEh.',
        type: 'website',
    },
};

const features = [
    {
        icon: MapPin,
        title: 'Visual Seat Maps',
        desc: 'Design detailed seating layouts with multiple sections, levels, and pricing tiers — exactly as your venue looks.',
    },
    {
        icon: Ticket,
        title: 'Smart Ticketing',
        desc: 'Sell tickets with real-time seat locking to prevent double-booking. Buyers see availability live.',
    },
    {
        icon: Users,
        title: 'Manual Reservations',
        desc: 'Admins can reserve seats directly for VIPs, sponsors, or walk-ins with full control over pricing.',
    },
    {
        icon: Zap,
        title: 'Instant Setup',
        desc: 'Create an event in minutes. Upload your venue map, set pricing, publish — you\'re done.',
    },
    {
        icon: Shield,
        title: 'Secure Payments',
        desc: 'Stripe-powered checkout with fraud protection. Attendees pay safely, you get paid fast.',
    },
    {
        icon: BarChart3,
        title: 'Real-Time Dashboard',
        desc: 'Track sales, manage orders, download PDF tickets, and resend confirmations from one place.',
    },
];

const steps = [
    { step: '01', title: 'Create your organization', desc: 'Sign up and get your own branded events page at /events/your-name.' },
    { step: '02', title: 'Design your venue', desc: 'Build a seating map with rows, sections, and custom pricing for each area.' },
    { step: '03', title: 'Publish your event', desc: 'Add event details, set a date, link to your venue, and go live instantly.' },
    { step: '04', title: 'Sell & manage', desc: 'Tickets sell in real time. Track orders, manage reservations, and download reports.' },
];

const faqs = [
    {
        q: 'How do I get a SeatEh page for my organization?',
        a: 'Contact us or request an account from an admin. Once your Organization account is created, you get a dedicated page at /events/your-org-slug where attendees can browse and book your events.',
    },
    {
        q: 'Can I reserve seats without payment?',
        a: 'Yes. Admins and organization users can manually reserve any available seat for free or at a custom price — perfect for comps, VIPs, or walk-ins.',
    },
    {
        q: 'What happens if two people select the same seat?',
        a: 'SeatEh uses real-time seat locking. When a buyer selects a seat, it\'s temporarily locked for them during checkout. No double-bookings.',
    },
    {
        q: 'Can attendees download their tickets?',
        a: 'Yes. After purchase, attendees receive a confirmation email with a downloadable PDF ticket that includes a unique QR code per seat.',
    },
    {
        q: 'Do you support multiple pricing sections?',
        a: 'Absolutely. Each venue can have different sections (VIP, General, Balcony, etc.) with independent pricing. Pricing is set per section when designing the seating map.',
    },
    {
        q: 'Is the platform mobile-friendly?',
        a: 'Yes. The seat selection map, checkout, and organization landing pages are all fully responsive and optimized for mobile browsers.',
    },
];

export default function EventsLandingPage() {
    return (
        <div className="min-h-screen bg-[#060606] text-white overflow-x-hidden">

            {/* Nav */}
            <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#060606]/80 backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                    <span className="text-xl font-black tracking-tight">Seat<span className="text-emerald-400">Eh</span></span>
                    <div className="flex items-center gap-3">
                        <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2">Sign In</Link>
                        <Link href="/login" className="text-sm font-bold px-4 py-2 bg-emerald-500 text-black rounded-xl hover:bg-emerald-400 transition-colors">
                            Get Started
                        </Link>
                    </div>
                </div>
            </nav>

            {/* Hero */}
            <section className="relative overflow-hidden pt-24 pb-32 px-6">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.15),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_60%,rgba(16,185,129,0.05),transparent)]" />
                {/* Grid lines */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />

                <div className="relative max-w-5xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-widest mb-8">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Modern Ticketing Platform
                    </div>
                    <h1 className="text-6xl sm:text-8xl font-black tracking-tighter leading-[0.85] mb-8">
                        Tickets that work<br />
                        <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">
                            as hard as you do.
                        </span>
                    </h1>
                    <p className="text-gray-400 text-xl max-w-2xl mx-auto leading-relaxed mb-12">
                        SeatEh gives organizations a beautiful, seat-by-seat ticketing experience. Design your venue, publish your event, and sell tickets — in minutes.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/login" className="flex items-center gap-2 px-8 py-4 bg-emerald-500 text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/25 hover:shadow-emerald-400/30 hover:-translate-y-0.5">
                            Start for free <ArrowRight size={16} />
                        </Link>
                        <a href="#how-it-works" className="flex items-center gap-2 px-8 py-4 border border-neutral-800 text-gray-400 font-bold text-sm rounded-2xl hover:border-neutral-600 hover:text-white transition-all">
                            See how it works <ChevronDown size={16} />
                        </a>
                    </div>

                    {/* Social proof */}
                    <div className="mt-16 flex items-center justify-center gap-2">
                        {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="currentColor" className="text-emerald-500" />)}
                        <span className="text-gray-400 text-sm ml-2">Loved by event organizers everywhere</span>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section id="features" className="py-24 px-6 border-t border-white/5">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-16">
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Features</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Everything you need to sell out.</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map(({ icon: Icon, title, desc }) => (
                            <div key={title} className="group p-6 rounded-2xl bg-neutral-900/40 border border-neutral-800 hover:border-emerald-500/30 hover:bg-neutral-900/70 transition-all">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4 group-hover:bg-emerald-500/15 transition-colors">
                                    <Icon size={18} className="text-emerald-400" />
                                </div>
                                <h3 className="font-black text-white mb-2">{title}</h3>
                                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section id="how-it-works" className="py-24 px-6 border-t border-white/5">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-16">
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Process</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Up and running in 4 steps.</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {steps.map(({ step, title, desc }, i) => (
                            <div key={step} className="relative">
                                {i < steps.length - 1 && (
                                    <div className="hidden lg:block absolute top-6 left-[calc(100%_-_12px)] w-1/2 h-px bg-gradient-to-r from-emerald-500/30 to-transparent z-10" />
                                )}
                                <div className="p-6 rounded-2xl bg-neutral-900/40 border border-neutral-800 h-full">
                                    <span className="text-4xl font-black text-emerald-500/20 leading-none block mb-4">{step}</span>
                                    <h3 className="font-black text-white mb-2">{title}</h3>
                                    <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Pricing CTA */}
            <section className="py-24 px-6 border-t border-white/5">
                <div className="max-w-3xl mx-auto">
                    <div className="relative rounded-3xl overflow-hidden border border-emerald-500/20 bg-gradient-to-br from-emerald-950/60 to-black p-12 text-center">
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.1),transparent_70%)]" />
                        <div className="relative">
                            <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Ready to get started?</p>
                            <h2 className="text-4xl sm:text-5xl font-black tracking-tighter mb-6">
                                Your events deserve<br />a better platform.
                            </h2>
                            <ul className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-gray-400 mb-10">
                                {['Custom seating maps', 'Real-time updates', 'PDF ticket generation', 'Admin dashboard'].map(item => (
                                    <li key={item} className="flex items-center gap-2">
                                        <Check size={14} className="text-emerald-500 shrink-0" /> {item}
                                    </li>
                                ))}
                            </ul>
                            <Link href="/login" className="inline-flex items-center gap-2 px-10 py-4 bg-emerald-500 text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/20">
                                Get your event page <ArrowRight size={16} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* FAQ */}
            <section id="faq" className="py-24 px-6 border-t border-white/5">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-16">
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">FAQ</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Common questions.</h2>
                    </div>
                    <div className="space-y-4">
                        {faqs.map(({ q, a }) => (
                            <details key={q} className="group p-6 rounded-2xl bg-neutral-900/40 border border-neutral-800 hover:border-neutral-700 transition-colors cursor-pointer">
                                <summary className="flex items-center justify-between font-black text-white list-none">
                                    {q}
                                    <ChevronDown size={18} className="text-gray-500 group-open:rotate-180 transition-transform shrink-0 ml-4" />
                                </summary>
                                <p className="mt-4 text-gray-400 text-sm leading-relaxed">{a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-white/5 py-12 px-6">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <span className="text-xl font-black tracking-tight">Seat<span className="text-emerald-400">Eh</span></span>
                    <p className="text-xs text-gray-600 uppercase tracking-widest">© {new Date().getFullYear()} SeatEh · Smarter Ticketing for Live Events</p>
                    <Link href="/admin" className="text-xs text-gray-600 hover:text-gray-400 transition-colors">Admin Dashboard</Link>
                </div>
            </footer>
        </div>
    );
}
