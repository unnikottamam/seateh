'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Ticket, MapPin, Users, Zap, Shield, BarChart3, ArrowRight, Check, Play, LayoutGrid, Building2, type LucideIcon } from 'lucide-react';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import Footer from '@/components/Footer';
import PublicHeader from '@/components/PublicHeader';
import { useEffect, useRef, useState } from 'react';

/* ─── Animation config ─── */
const ease = [0.22, 1, 0.36, 1] as const;
const vp = { once: true, margin: '-60px' as const };

const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};
const fadeIn = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.5 } },
};
const slideLeft = {
    hidden: { opacity: 0, x: -36 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease } },
};
const slideRight = {
    hidden: { opacity: 0, x: 36 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease } },
};
const scaleIn = {
    hidden: { opacity: 0, scale: 0.96 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.6, ease } },
};
const stagger = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
};
const item = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
};

/* ─── Data ─── */
interface Feature { icon: LucideIcon; title: string; desc: string }
const features: Feature[] = [
    { icon: MapPin,     title: 'Visual Seat Maps',       desc: 'Design detailed seating layouts with multiple sections, levels, and pricing tiers — exactly as your venue looks.' },
    { icon: Ticket,     title: 'Smart Ticketing',        desc: 'Sell tickets with real-time seat locking to prevent double-booking. Buyers see availability live.' },
    { icon: Users,      title: 'Manual Reservations',    desc: 'Admins can reserve seats directly for VIPs, sponsors, or walk-ins with full control over pricing.' },
    { icon: Zap,        title: 'Instant Setup',          desc: "Create an event in minutes. Upload your venue map, set pricing, publish — you're done." },
    { icon: Shield,     title: 'Secure Payments',        desc: 'Secure payment processing with built-in fraud protection. Attendees pay safely, you get paid fast.' },
    { icon: BarChart3,  title: 'Real-Time Dashboard',    desc: 'Track sales, manage orders, download PDF tickets, and resend confirmations from one place.' },
];

interface Step { step: string; title: string; desc: string }
const seatSelectionSteps: Step[] = [
    { step: '01', title: 'Create your organization',    desc: 'Sign up and get your own branded event page at /events/your-org — shareable and always live.' },
    { step: '02', title: 'Build your seating map',      desc: 'Design your venue layout with rows, named sections (VIP, General, Balcony), and per-section pricing tiers.' },
    { step: '03', title: 'Publish your event',          desc: 'Set your event date, add details, link it to your venue map, and go live in minutes.' },
    { step: '04', title: 'Sell tickets & manage orders',desc: 'Attendees pick their exact seats in real time. Track sales, manage reservations, and download PDF reports.' },
];
const ticketOnlySteps: Step[] = [
    { step: '01', title: 'Create your organization',    desc: 'Sign up and get your own branded event page at /events/your-org — shareable and always live.' },
    { step: '02', title: 'Define your ticket types',    desc: 'Add ticket types (Regular, VIP, Student) with per-category pricing (Adult, Child, Senior) and quantity limits.' },
    { step: '03', title: 'Publish your event',          desc: 'Add event info, set your date, and go live instantly — no seating map required.' },
    { step: '04', title: 'Sell tickets & manage orders',desc: 'Attendees choose ticket quantities, pay securely online, and receive digital tickets by email.' },
];

interface FAQ { q: string; a: string }
const faqs: FAQ[] = [
    { q: 'How do I get a SeatEh event page?',              a: 'Register for an account and your dedicated event page at /events/your-slug is ready immediately. Share it anywhere — attendees can browse and book your events directly from that page.' },
    { q: 'Can I reserve seats without payment?',           a: 'Yes. Admins and organization users can manually reserve any available seat for free or at a custom price — perfect for comps, VIPs, or walk-ins.' },
    { q: 'What happens if two people select the same seat?',a: "SeatEh uses real-time seat locking. When a buyer selects a seat, it's temporarily locked for them during checkout. No double-bookings." },
    { q: 'Can attendees download their tickets?',          a: 'Yes. After purchase, attendees receive a confirmation email with a downloadable PDF ticket that includes a unique QR code per seat.' },
    { q: 'Do you support multiple pricing sections?',      a: 'Absolutely. Each venue can have different sections (VIP, General, Balcony, etc.) with independent pricing. Pricing is set per section when designing the seating map.' },
    { q: 'Is the platform mobile-friendly?',               a: 'Yes. The seat selection map, checkout, and organization landing pages are all fully responsive and optimized for mobile browsers.' },
    { q: 'Who can use SeatEh to sell tickets?',            a: "Anyone hosting a live event — theatres, concert venues, sports clubs, schools, churches, community groups, festivals, charities, conferences, independent artists, and more. If you're running an event with tickets, SeatEh handles the rest." },
    { q: 'Are there any upfront costs to get started on SeatEh?', a: 'Register for an account and your branded event page at seateh.com/events/your-slug is ready immediately. From there, you control your events, pricing, and ticket inventory directly from your dashboard.' },
];

const seatSelectionHighlights = [
    'Custom venue seating map designer',
    'Real-time seat locking — no double-bookings',
    'Multiple sections with independent pricing (VIP, General, Balcony)',
    'PDF tickets with unique QR codes per seat',
    'Admin manual reservations for VIPs & complimentary seats',
];
const ticketOnlyHighlights = [
    'Multiple ticket types (Regular, VIP, Student, Senior, Child)',
    'Per-category pricing and per-type quantity caps',
    'Secure checkout via major payment gateways',
    'Email delivery — no printing required',
    'Free events with OTP confirmation flow',
];
const orgTypes = [
    'Theatres & Performing Arts','Concert Venues','Sports Clubs & Leagues',
    'Schools & Universities','Churches & Community Groups','Festivals & Fairs',
    'Conferences & Summits','Charities & Fundraisers','Gyms & Fitness Studios','Comedy & Improv Clubs',
];

/* ─── Component ─── */
export default function EventsLandingClient() {
    const [videoPlaying, setVideoPlaying] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            const anchor = (e.target as HTMLElement).closest('a[href^="#"]');
            if (!anchor) return;
            const id = anchor.getAttribute('href')?.slice(1);
            if (id) { const el = document.getElementById(id); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
        };
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, []);

    return (
        <div className="min-h-screen bg-pub-bg text-pub-hi overflow-x-clip">

            <PublicHeader />

            {/* Hero */}
            <section className="relative overflow-hidden pt-24 pb-32 px-6">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.15),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_60%,rgba(16,185,129,0.05),transparent)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />

                <div className="relative max-w-5xl lg:max-w-6xl mx-auto text-center">
                    {/* Badge */}
                    <motion.div
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease }}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-widest mb-8"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Canada&apos;s Event Ticketing Platform
                    </motion.div>

                    {/* Headline */}
                    <motion.h1
                        initial={{ opacity: 0, y: 28 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.65, delay: 0.1, ease }}
                        className="text-6xl sm:text-8xl font-black tracking-tighter leading-[0.85] mb-8"
                    >
                        Tickets that work<br />
                        <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">
                            as hard as you do.
                        </span>
                    </motion.h1>

                    {/* Description */}
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.22, ease }}
                        className="text-pub-txt text-xl max-w-2xl mx-auto leading-relaxed mb-12"
                    >
                        The modern event ticketing platform for anyone hosting events in Canada. Design your venue map, set ticket types, publish your event, and sell tickets online — in minutes, with no hidden fees.
                    </motion.p>

                    {/* Buttons */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.34, ease }}
                        className="flex flex-col sm:flex-row items-center justify-center gap-4"
                    >
                        <Link href="/register" className="flex items-center gap-2 px-8 py-4 bg-emerald-500 text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/25 hover:shadow-emerald-400/30 hover:-translate-y-0.5">
                            Request Access <ArrowRight size={16} />
                        </Link>
                        <a href="#how-it-works" className="flex items-center gap-2 px-8 py-4 border border-pub-edge text-pub-txt font-bold text-sm rounded-2xl hover:border-pub-edge-lt hover:text-pub-hi transition-all">
                            See how it works
                        </a>
                    </motion.div>

                    {/* Video showcase */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 24 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.48, ease }}
                        className="mt-16"
                    >
                        <div className="flex items-center justify-center gap-3 mb-6">
                            <div className="h-px w-16 bg-gradient-to-r from-transparent to-pub-divider/20" />
                            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-pub-sub">See it in action</p>
                            <div className="h-px w-16 bg-gradient-to-l from-transparent to-pub-divider/20" />
                        </div>

                        <div className="relative max-w-3xl sm:max-w-4xl lg:max-w-5xl mx-auto group">
                            <div className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-emerald-500/25 via-teal-500/10 to-transparent blur-2xl opacity-50 group-hover:opacity-75 transition-opacity duration-500 pointer-events-none" />
                            <div className="relative rounded-2xl overflow-hidden border border-pub-edge shadow-2xl shadow-black/60">
                                {/* Chrome bar */}
                                <div className="flex items-center gap-2 px-4 py-3 bg-pub-panel/80 border-b border-pub-edge backdrop-blur-sm">
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-3 h-3 rounded-full bg-red-500/70" />
                                        <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
                                        <span className="w-3 h-3 rounded-full bg-emerald-500/70" />
                                    </div>
                                    <div className="flex-1 flex justify-center">
                                        <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-pub-ink/60 border border-pub-edge text-[10px] text-pub-sub font-mono">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            seateh.com/events/your-org
                                        </div>
                                    </div>
                                </div>
                                {/* Video area */}
                                <div className="relative aspect-video bg-pub-ink">
                                    {videoPlaying ? (
                                        <video ref={videoRef} className="w-full h-full object-cover" controls autoPlay src="/demo.mp4" />
                                    ) : (
                                        <>
                                            <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/80 via-pub-bg to-pub-panel" />
                                            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:40px_40px]" />
                                            <div className="absolute inset-0 flex items-center justify-center opacity-10">
                                                <div className="grid grid-cols-8 gap-1.5">
                                                    {[...Array(40)].map((_, i) => (
                                                        <div key={i} className={`w-5 h-4 rounded-sm ${i % 7 === 0 ? 'bg-emerald-400' : i % 5 === 0 ? 'bg-violet-400' : 'bg-pub-divider'}`} />
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_60%_at_50%_50%,rgba(16,185,129,0.12),transparent)]" />
                                            <button onClick={() => setVideoPlaying(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-5 group/play" aria-label="Play demo video">
                                                <div className="relative">
                                                    <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                                                    <span className="absolute -inset-3 rounded-full bg-emerald-500/10 animate-ping [animation-delay:0.3s]" />
                                                    <div className="relative w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center shadow-2xl shadow-emerald-500/50 group-hover/play:bg-emerald-400 group-hover/play:scale-110 transition-all duration-300">
                                                        <Play size={28} className="text-black ml-1" fill="currentColor" />
                                                    </div>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-pub-hi text-sm font-black">Watch the demo</p>
                                                    <p className="text-pub-sub text-xs mt-0.5">2 min overview</p>
                                                </div>
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                        <p className="text-center text-xs text-pub-dim mt-4">See how easy it is to set up your event and start selling tickets</p>
                    </motion.div>
                </div>
            </section>

            {/* Features */}
            <section id="features" className="relative overflow-hidden py-24 px-6 border-t border-pub-divider/5 bg-[#09090b]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_100%_0%,rgba(20,184,166,0.07),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_0%_100%,rgba(16,185,129,0.04),transparent)]" />
                <div className="relative max-w-6xl mx-auto">
                    <motion.div
                        variants={fadeUp} initial="hidden" whileInView="visible" viewport={vp}
                        className="text-center mb-16"
                    >
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Features</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Everything you need to sell out.</h2>
                    </motion.div>
                    <motion.div
                        variants={stagger} initial="hidden" whileInView="visible" viewport={vp}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                        {features.map(({ icon: Icon, title, desc }) => (
                            <motion.div key={title} variants={item} className="group p-6 rounded-2xl bg-pub-panel/40 border border-pub-edge hover:border-emerald-500/30 hover:bg-pub-panel/70 transition-all">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4 group-hover:bg-emerald-500/15 transition-colors">
                                    <Icon size={18} className="text-emerald-400" />
                                </div>
                                <h3 className="font-black text-pub-hi mb-2">{title}</h3>
                                <p className="text-pub-sub text-sm leading-relaxed">{desc}</p>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* Event Type Cards */}
            <section id="event-types" className="relative overflow-hidden py-24 px-6 border-t border-pub-divider/5 bg-pub-bg">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_100%,rgba(139,92,246,0.07),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_0%_0%,rgba(16,185,129,0.05),transparent)]" />
                <div className="relative max-w-6xl mx-auto">
                    <motion.div
                        variants={fadeUp} initial="hidden" whileInView="visible" viewport={vp}
                        className="text-center mb-12"
                    >
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Two formats, one platform</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Pick the format that fits your event.</h2>
                        <p className="text-pub-sub text-lg mt-4 max-w-2xl mx-auto">
                            SeatEh supports interactive seat selection and flexible general-admission ticketing —
                            so every type of event organizer feels right at home.
                        </p>
                    </motion.div>

                    <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-4 -mx-6 px-6 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
                        {/* Seat Selection Card */}
                        <motion.article
                            variants={slideLeft} initial="hidden" whileInView="visible" viewport={vp}
                            className="snap-start shrink-0 w-[88%] sm:w-[78%] lg:w-auto lg:shrink-0 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/40 to-pub-bg p-7 flex flex-col"
                        >
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                    <LayoutGrid size={18} className="text-emerald-400" />
                                </div>
                                <div>
                                    <h3 className="font-black text-pub-hi text-lg tracking-tight leading-none">Seat Selection Events</h3>
                                    <p className="text-emerald-400/70 text-xs mt-0.5">Interactive venue map · assign exact seats</p>
                                </div>
                            </div>
                            <p className="text-pub-txt text-sm leading-relaxed mb-6">
                                Let attendees choose their exact seat from a live, interactive map of your venue.
                                Ideal for any event where location inside the venue matters — front row or balcony, VIP or general.
                            </p>
                            <div className="mb-6">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-pub-dim mb-3">Best for</p>
                                <div className="flex flex-wrap gap-2">
                                    {['Concerts & Live Music','Theatre & Performing Arts','Sports & Arena Events','Galas & Award Ceremonies'].map(t => (
                                        <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/15 text-emerald-300 font-bold">{t}</span>
                                    ))}
                                </div>
                            </div>
                            <ul className="space-y-2.5 mb-8 flex-1">
                                {seatSelectionHighlights.map(h => (
                                    <li key={h} className="flex items-start gap-2.5 text-sm text-pub-txt">
                                        <Check size={14} className="text-emerald-500 mt-0.5 shrink-0" />{h}
                                    </li>
                                ))}
                            </ul>
                            <Link href="/register" className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm transition-all">
                                Create a Seated Event <ArrowRight size={14} />
                            </Link>
                        </motion.article>

                        {/* Ticket-Only Card */}
                        <motion.article
                            variants={slideRight} initial="hidden" whileInView="visible" viewport={vp}
                            className="snap-start shrink-0 w-[88%] sm:w-[78%] lg:w-auto lg:shrink-0 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/30 to-pub-bg p-7 flex flex-col"
                        >
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                                    <Ticket size={18} className="text-violet-400" />
                                </div>
                                <div>
                                    <h3 className="font-black text-pub-hi text-lg tracking-tight leading-none">Ticket-Only Events</h3>
                                    <p className="text-violet-400/70 text-xs mt-0.5">General admission · no seat map needed</p>
                                </div>
                            </div>
                            <p className="text-pub-txt text-sm leading-relaxed mb-6">
                                Sell tickets by type and quantity — no seating map required. Flexible pricing,
                                multiple ticket categories, and instant secure checkout. Even free events are covered.
                            </p>
                            <div className="mb-6">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-pub-dim mb-3">Best for</p>
                                <div className="flex flex-wrap gap-2">
                                    {['Festivals & Outdoor Events','Workshops & Classes','Community & Charity Events','Parties & Private Events'].map(t => (
                                        <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/15 text-violet-300 font-bold">{t}</span>
                                    ))}
                                </div>
                            </div>
                            <ul className="space-y-2.5 mb-8 flex-1">
                                {ticketOnlyHighlights.map(h => (
                                    <li key={h} className="flex items-start gap-2.5 text-sm text-pub-txt">
                                        <Check size={14} className="text-violet-400 mt-0.5 shrink-0" />{h}
                                    </li>
                                ))}
                            </ul>
                            <Link href="/register" className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-sm transition-all">
                                Create a Ticket Event <ArrowRight size={14} />
                            </Link>
                        </motion.article>
                    </div>
                    <p className="text-center text-xs text-pub-dim mt-3 lg:hidden">Swipe to compare ›</p>
                </div>
            </section>

            {/* For Organizations */}
            <section id="for-organizations" className="relative overflow-hidden py-24 px-6 border-t border-pub-divider/5 bg-[#09090b]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_0%_50%,rgba(16,185,129,0.08),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_100%_100%,rgba(20,184,166,0.05),transparent)]" />
                <div className="relative max-w-6xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                        {/* Left */}
                        <motion.div variants={slideLeft} initial="hidden" whileInView="visible" viewport={vp}>
                            <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">For event creators</p>
                            <h2 className="text-4xl sm:text-5xl font-black tracking-tighter leading-[0.9] mb-6">
                                Your events.<br />
                                <span className="text-emerald-400">Your way.</span><br />
                                Your platform.
                            </h2>
                            <p className="text-pub-txt text-lg leading-relaxed mb-8">
                                SeatEh gives you a permanent, professional ticketing presence — without
                                enterprise complexity or pricing. Whether you sell 50 tickets or 50,000, you&apos;re in full control.
                            </p>
                            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={vp} className="space-y-5 mb-10">
                                {[
                                    { title: 'Your own branded event page',          desc: 'Get a permanent, shareable page at seateh.com/events/your-org. Link it anywhere — attendees always know where to find you.' },
                                    { title: 'No interference, complete control',     desc: 'Set your own prices, manage your own inventory, export your own order data. Your events run on your terms.' },
                                    { title: 'Seated or general admission — your choice', desc: 'Run a structured theatre show with assigned seating one night and a general-admission festival the next. Both formats, one dashboard.' },
                                ].map(({ title, desc }) => (
                                    <motion.div key={title} variants={item} className="flex gap-3">
                                        <div className="w-5 h-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                                            <Check size={10} className="text-emerald-500" />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-pub-hi text-sm mb-1">{title}</h3>
                                            <p className="text-pub-sub text-sm leading-relaxed">{desc}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                            <Link href="/register" className="inline-flex items-center gap-2 px-7 py-3.5 bg-emerald-500 text-black font-black text-sm rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20">
                                Start selling tickets on SeatEh <ArrowRight size={14} />
                            </Link>
                        </motion.div>

                        {/* Right */}
                        <motion.div variants={slideRight} initial="hidden" whileInView="visible" viewport={vp} className="rounded-2xl border border-pub-edge bg-pub-panel/30 p-7">
                            <div className="flex items-center gap-2 mb-5">
                                <Building2 size={15} className="text-emerald-500" />
                                <p className="text-sm font-black text-pub-hi">Who hosts events on SeatEh</p>
                            </div>
                            <div className="flex flex-wrap gap-2 mb-8">
                                {orgTypes.map(type => (
                                    <span key={type} className="text-xs px-3 py-1.5 rounded-full border border-pub-edge-lt bg-pub-edge/50 text-gray-300 font-bold">{type}</span>
                                ))}
                            </div>
                            <div className="border-t border-pub-edge pt-6 space-y-4">
                                {[
                                    { label: 'Event formats',       value: 'Seated & General Admission' },
                                    { label: 'Payment processing',  value: 'Major gateways supported' },
                                    { label: 'Ticket delivery',     value: 'Email PDF with QR code' },
                                    { label: 'Seat management',     value: 'Real-time admin dashboard' },
                                    { label: 'Free events',         value: 'OTP confirmation flow' },
                                ].map(({ label, value }) => (
                                    <div key={label} className="flex items-center justify-between gap-4">
                                        <span className="text-xs text-pub-sub">{label}</span>
                                        <span className="text-xs font-black text-emerald-400 text-right">{value}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-6 pt-6 border-t border-pub-edge">
                                <p className="text-xs text-pub-dim leading-relaxed">
                                    Ready to sell tickets for your next event?{' '}
                                    <Link href="/register" className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 font-bold">Get started free</Link>{' '}
                                    and have your event page live in minutes.
                                </p>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section id="how-it-works" className="relative overflow-hidden py-24 px-6 border-t border-pub-divider/5 bg-pub-bg">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_60%_at_50%_0%,rgba(99,102,241,0.06),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_30%_40%_at_100%_100%,rgba(16,185,129,0.04),transparent)]" />
                <div className="relative max-w-6xl mx-auto">
                    <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={vp} className="text-center mb-16">
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">How It Works</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Up and running in 4 steps.</h2>
                        <p className="text-pub-sub text-lg mt-4 max-w-2xl mx-auto">
                            Choose the event format that fits your needs — interactive seat selection or flexible ticket-only sales.
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                        {/* Seat Selection track */}
                        <motion.div variants={slideLeft} initial="hidden" whileInView="visible" viewport={vp} className="space-y-4">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                    <LayoutGrid size={16} className="text-emerald-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-pub-hi tracking-tight">Seat Selection Events</h3>
                                    <p className="text-xs text-pub-sub">Attendees pick their exact seat from an interactive venue map</p>
                                </div>
                            </div>
                            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={vp}>
                                {seatSelectionSteps.map(({ step, title, desc }, i) => (
                                    <motion.div key={step} variants={item} className="flex gap-4">
                                        <div className="flex flex-col items-center shrink-0">
                                            <span className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[10px] font-black text-emerald-400 tabular-nums">{step}</span>
                                            {i < seatSelectionSteps.length - 1 && <div className="w-px flex-1 bg-emerald-500/10 my-1" />}
                                        </div>
                                        <div className="pb-6">
                                            <h4 className="font-black text-pub-hi text-sm mb-1">{title}</h4>
                                            <p className="text-pub-sub text-sm leading-relaxed">{desc}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                        </motion.div>

                        {/* Ticket Only track */}
                        <motion.div variants={slideRight} initial="hidden" whileInView="visible" viewport={vp} className="space-y-4 lg:border-l lg:border-pub-divider/5 lg:pl-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                                    <Ticket size={16} className="text-violet-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-pub-hi tracking-tight">Ticket-Only Events</h3>
                                    <p className="text-xs text-pub-sub">Sell tickets by type and quantity — no seating map needed</p>
                                </div>
                            </div>
                            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={vp}>
                                {ticketOnlySteps.map(({ step, title, desc }, i) => (
                                    <motion.div key={step} variants={item} className="flex gap-4">
                                        <div className="flex flex-col items-center shrink-0">
                                            <span className="w-8 h-8 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-[10px] font-black text-violet-400 tabular-nums">{step}</span>
                                            {i < ticketOnlySteps.length - 1 && <div className="w-px flex-1 bg-violet-500/10 my-1" />}
                                        </div>
                                        <div className="pb-6">
                                            <h4 className="font-black text-pub-hi text-sm mb-1">{title}</h4>
                                            <p className="text-pub-sub text-sm leading-relaxed">{desc}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="relative overflow-hidden py-24 px-6 border-t border-pub-divider/5 bg-[#09090b]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_50%,rgba(16,185,129,0.06),transparent)]" />
                <div className="max-w-3xl mx-auto">
                    <motion.div variants={scaleIn} initial="hidden" whileInView="visible" viewport={vp}
                        className="relative rounded-3xl overflow-hidden border border-emerald-500/20 bg-gradient-to-br from-emerald-950/60 to-pub-bg p-12 text-center"
                    >
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.1),transparent_70%)]" />
                        <div className="relative">
                            <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Ready to get started?</p>
                            <h2 className="text-4xl sm:text-5xl font-black tracking-tighter mb-6">
                                Your events deserve<br />a better platform.
                            </h2>
                            <ul className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-pub-txt mb-10">
                                {['Custom seating maps','Real-time updates','PDF ticket generation','Admin dashboard'].map(i => (
                                    <li key={i} className="flex items-center gap-2"><Check size={14} className="text-emerald-500 shrink-0" />{i}</li>
                                ))}
                            </ul>
                            <Link href="/register" className="inline-flex items-center gap-2 px-10 py-4 bg-emerald-500 text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/20">
                                Get your event page <ArrowRight size={16} />
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* FAQ */}
            <section id="faq" className="relative overflow-hidden py-24 px-6 border-t border-pub-divider/5 bg-pub-bg">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_100%_50%,rgba(139,92,246,0.06),transparent)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_0%_100%,rgba(16,185,129,0.04),transparent)]" />
                <div className="relative max-w-3xl mx-auto">
                    <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={vp} className="text-center mb-16">
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">FAQ</p>
                        <h2 className="text-4xl sm:text-5xl font-black tracking-tighter">Common questions.</h2>
                    </motion.div>
                    <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={vp}>
                        <Accordion type="single" collapsible className="space-y-4">
                            {faqs.map(({ q, a }) => (
                                <motion.div key={q} variants={item}>
                                    <AccordionItem value={q}>
                                        <AccordionTrigger>{q}</AccordionTrigger>
                                        <AccordionContent>{a}</AccordionContent>
                                    </AccordionItem>
                                </motion.div>
                            ))}
                        </Accordion>
                    </motion.div>
                </div>
            </section>

            <Footer />
        </div>
    );
}
