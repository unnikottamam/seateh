'use client';

import Link from 'next/link';
import { Ticket, MapPin, Users, Zap, Shield, BarChart3, ArrowRight, Check, Star, LayoutGrid, type LucideIcon } from 'lucide-react';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import Footer from '@/components/Footer';
import { useEffect } from 'react';


interface Feature {
    icon: LucideIcon
    title: string
    desc: string
}

const features: Feature[] = [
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

interface Step {
    step: string
    title: string
    desc: string
}

const seatSelectionSteps: Step[] = [
    { step: '01', title: 'Create your organization', desc: 'Sign up and get your own branded event page at /events/your-org — shareable and always live.' },
    { step: '02', title: 'Build your seating map', desc: 'Design your venue layout with rows, named sections (VIP, General, Balcony), and per-section pricing tiers.' },
    { step: '03', title: 'Publish your event', desc: 'Set your event date, add details, link it to your venue map, and go live in minutes.' },
    { step: '04', title: 'Sell tickets & manage orders', desc: 'Attendees pick their exact seats in real time. Track sales, manage reservations, and download PDF reports.' },
];

const ticketOnlySteps: Step[] = [
    { step: '01', title: 'Create your organization', desc: 'Sign up and get your own branded event page at /events/your-org — shareable and always live.' },
    { step: '02', title: 'Define your ticket types', desc: 'Add ticket types (Regular, VIP, Student) with per-category pricing (Adult, Child, Senior) and quantity limits.' },
    { step: '03', title: 'Publish your event', desc: 'Add event info, set your date, and go live instantly — no seating map required.' },
    { step: '04', title: 'Sell tickets & manage orders', desc: 'Attendees choose ticket quantities, pay securely via Stripe, and receive digital tickets by email.' },
];

interface FAQ {
    q: string
    a: string
}

const faqs: FAQ[] = [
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

export default function EventsLandingClient() {
    // Smooth scroll for all #hash links
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            const anchor = target.closest('a[href^="#"]');
            if (!anchor) return;
            const href = anchor.getAttribute('href');
            if (!href) return;
            const id = href.slice(1);
            const el = document.getElementById(id);
            if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        };
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, []);

    return (
        <div className="min-h-screen bg-[#060606] text-white overflow-x-hidden">

            {/* Nav */}
            <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#060606]/80 backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                        Seat<span className="text-emerald-400">Eh</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2">Sign In</Link>
                        <Link href="/register" className="text-sm font-bold px-4 py-2 bg-emerald-500 text-black rounded-xl hover:bg-emerald-400 transition-colors">
                            Get Started
                        </Link>
                    </div>
                </div>
            </nav>

            {/* Hero */}
            <section className="relative overflow-hidden pt-24 pb-32 px-6">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.15),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_60%,rgba(16,185,129,0.05),transparent)]" />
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
                        <Link href="/register" className="flex items-center gap-2 px-8 py-4 bg-emerald-500 text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/25 hover:shadow-emerald-400/30 hover:-translate-y-0.5">
                            Request Access <ArrowRight size={16} />
                        </Link>
                        <a href="#how-it-works" className="flex items-center gap-2 px-8 py-4 border border-neutral-800 text-gray-400 font-bold text-sm rounded-2xl hover:border-neutral-600 hover:text-white transition-all">
                            See how it works
                        </a>
                    </div>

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
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">How It Works</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Up and running in 4 steps.</h2>
                        <p className="text-gray-500 text-lg mt-4 max-w-2xl mx-auto">
                            Choose the event format that fits your needs — interactive seat selection or flexible ticket-only sales.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                        {/* Seat Selection track */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                    <LayoutGrid size={16} className="text-emerald-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-white tracking-tight">Seat Selection Events</h3>
                                    <p className="text-xs text-gray-500">Attendees pick their exact seat from an interactive venue map</p>
                                </div>
                            </div>
                            {seatSelectionSteps.map(({ step, title, desc }, i) => (
                                <div key={step} className="flex gap-4">
                                    <div className="flex flex-col items-center shrink-0">
                                        <span className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[10px] font-black text-emerald-400 tabular-nums">{step}</span>
                                        {i < seatSelectionSteps.length - 1 && <div className="w-px flex-1 bg-emerald-500/10 my-1" />}
                                    </div>
                                    <div className="pb-6">
                                        <h4 className="font-black text-white text-sm mb-1">{title}</h4>
                                        <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Tickets Only track */}
                        <div className="space-y-4 lg:border-l lg:border-white/5 lg:pl-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                                    <Ticket size={16} className="text-violet-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-white tracking-tight">Ticket-Only Events</h3>
                                    <p className="text-xs text-gray-500">Sell tickets by type and quantity — no seating map needed</p>
                                </div>
                            </div>
                            {ticketOnlySteps.map(({ step, title, desc }, i) => (
                                <div key={step} className="flex gap-4">
                                    <div className="flex flex-col items-center shrink-0">
                                        <span className="w-8 h-8 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-[10px] font-black text-violet-400 tabular-nums">{step}</span>
                                        {i < ticketOnlySteps.length - 1 && <div className="w-px flex-1 bg-violet-500/10 my-1" />}
                                    </div>
                                    <div className="pb-6">
                                        <h4 className="font-black text-white text-sm mb-1">{title}</h4>
                                        <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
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
                            <Link href="/register" className="inline-flex items-center gap-2 px-10 py-4 bg-emerald-500 text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/20">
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
                    <Accordion type="single" collapsible className="space-y-4">
                        {faqs.map(({ q, a }) => (
                            <AccordionItem key={q} value={q}>
                                <AccordionTrigger>{q}</AccordionTrigger>
                                <AccordionContent>{a}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </section>

            <Footer />
        </div>
    );
}

