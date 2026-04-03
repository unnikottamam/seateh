import { type Metadata } from 'next';
import Link from 'next/link';
import {
    LayoutGrid, Ticket, Check, ArrowRight, ChevronRight,
    Zap, Shield, CreditCard, HelpCircle, DollarSign, Info,
} from 'lucide-react';
import { AnimateIn, StaggerIn, StaggerItem, fadeUpVariants, slideLeftVariants, slideRightVariants, scaleInVariants } from '@/components/ui/AnimateIn';
import PublicHeader from '@/components/PublicHeader';
import Footer from '@/components/Footer';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

export const metadata: Metadata = {
    title: 'Pricing — Transparent Ticket Fees | SeatEh',
    description: 'SeatEh charges a flat platform fee per ticket sold — CAD $0.85 for seat selection events and CAD $0.75 for ticket-only events. No monthly fees, no setup costs, no hidden charges. Pay only when you sell.',
    keywords: [
        'SeatEh pricing',
        'event ticketing fees Canada',
        'ticket platform fee',
        'sell tickets online cost',
        'event ticketing pricing Canada',
        'how much does event ticketing cost',
        'transparent ticket fees',
        'no monthly fee ticketing',
        'pay per ticket sold',
        'Canadian ticketing platform pricing',
        'seat selection ticketing cost',
        'general admission ticket fees',
    ],
    alternates: { canonical: `${APP_URL}/pricing` },
    openGraph: {
        title: 'Pricing — Transparent Ticket Fees | SeatEh',
        description: 'CAD $0.85 per ticket for seated events, $0.75 per ticket for ticket-only events. No setup fees, no monthly costs — you only pay when you sell.',
        url: `${APP_URL}/pricing`,
        siteName: 'SeatEh',
        type: 'website',
        locale: 'en_CA',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Transparent Ticketing Fees — SeatEh Pricing',
        description: 'CAD $0.85 per seated ticket, $0.75 per general-admission ticket. No monthly fees. Pay only when you sell.',
    },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

const pricingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'SeatEh Pricing',
    description: 'Transparent per-ticket platform fees for SeatEh event ticketing — seat selection and general-admission formats.',
    url: `${APP_URL}/pricing`,
    isPartOf: { '@type': 'WebSite', name: 'SeatEh', url: APP_URL },
    breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: APP_URL },
            { '@type': 'ListItem', position: 2, name: 'Pricing', item: `${APP_URL}/pricing` },
        ],
    },
};

const seatSelectionFeatures = [
    'Interactive venue map builder',
    'Named sections with per-section pricing',
    'Real-time seat availability tracking',
    'Live seat locking during checkout',
    'PDF tickets with QR codes',
    'Full order management dashboard',
    'Reservation confirmations via email',
    'Supabase Realtime seat updates',
];

const ticketOnlyFeatures = [
    'Multiple ticket types per event',
    'Quantity caps per ticket type',
    'General admission checkout flow',
    'PDF tickets with QR codes',
    'Full order management dashboard',
    'Attendee confirmation emails',
    'Free event OTP flow (no Stripe needed)',
    'Easy ticket type configuration',
];

const paymentGateways = [
    {
        name: 'Stripe',
        rate: '2.9% + $0.30',
        detail: 'Per successful card transaction. Industry-standard rates; lower rates available for high-volume organizations.',
        popular: true,
        color: 'violet',
    },
    {
        name: 'PayPal',
        rate: '3.49% + $0.49',
        detail: 'Per transaction for standard card/PayPal purchases. Rates may vary by account type and monthly volume.',
        popular: false,
        color: 'blue',
    },
    {
        name: 'Square',
        rate: '2.9% + $0.30',
        detail: 'Per online transaction. Competitive with Stripe for most use cases. Requires a Square account.',
        popular: false,
        color: 'emerald',
    },
];

const faqs = [
    {
        q: 'Do you charge a monthly or setup fee?',
        a: 'No. SeatEh has zero monthly fees, zero setup costs, and zero contracts. You only pay the platform fee when a ticket is sold. If you sell nothing, you pay nothing.',
    },
    {
        q: 'Who pays the platform fee — me or my attendees?',
        a: 'That\'s entirely up to you. You can absorb the fee into your ticket price, or pass it along to attendees as a service fee. SeatEh deducts the platform fee from each ticket sale before payout.',
    },
    {
        q: 'How does the payment gateway fee work?',
        a: 'Payment gateway fees (e.g. Stripe\'s 2.9% + $0.30 per transaction) are charged by the payment processor, not by SeatEh. These are applied to the full order total and are separate from the SeatEh per-ticket platform fee.',
    },
    {
        q: 'What happens for free events?',
        a: 'Free events use our OTP confirmation flow — no payment gateway required. There is no platform fee for free events. Attendees receive a confirmation code via email to claim their spot.',
    },
    {
        q: 'Do you take a percentage of my ticket revenue?',
        a: 'No. SeatEh charges only a flat per-ticket fee — CAD $0.85 for seat selection events and CAD $0.75 for ticket-only events. We never take a percentage of your revenue.',
    },
    {
        q: 'Can I use my own payment gateway?',
        a: 'Yes. SeatEh supports Stripe, PayPal, Square, and other major processors. You connect your own payment gateway credentials in your dashboard — SeatEh does not hold or manage your funds.',
    },
    {
        q: 'Are there any hidden fees?',
        a: 'None. The only fees are: SeatEh\'s flat platform fee per ticket, and your payment processor\'s standard transaction fee. Both are disclosed upfront before you publish any event.',
    },
];

function CostExample({ label, tickets, price, type }: { label: string; tickets: number; price: number; type: 'seated' | 'ticket' }) {
    const platformFee = type === 'seated' ? 0.85 : 0.75;
    const total = tickets * price;
    const seatehTotal = tickets * platformFee;
    const stripeTotal = total * 0.029 + 0.30;
    const netRevenue = total - seatehTotal - stripeTotal;

    return (
        <div className="rounded-xl border border-pub-edge bg-pub-panel/40 p-5 text-sm">
            <p className="font-black text-pub-hi mb-4">{label}</p>
            <div className="space-y-2.5">
                <div className="flex justify-between">
                    <span className="text-pub-sub">{tickets} × ${price.toFixed(2)} ticket</span>
                    <span className="font-bold text-pub-hi">${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-pub-sub">SeatEh fee ({tickets} × ${platformFee.toFixed(2)})</span>
                    <span className="font-bold text-red-400">−${seatehTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-pub-sub">Stripe (2.9% + $0.30)</span>
                    <span className="font-bold text-red-400">−${stripeTotal.toFixed(2)}</span>
                </div>
                <div className="h-px bg-pub-edge my-1" />
                <div className="flex justify-between">
                    <span className="font-black text-pub-hi">Your net revenue</span>
                    <span className="font-black text-emerald-400">${netRevenue.toFixed(2)}</span>
                </div>
            </div>
        </div>
    );
}

export default function PricingPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingJsonLd) }}
            />

            <div className="min-h-screen bg-pub-bg text-pub-hi flex flex-col">

                {/* Fixed background layers */}
                <div className="fixed inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.07),transparent)]" />
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:60px_60px]" />
                </div>

                <PublicHeader />

                <main className="relative flex-1">

                    {/* ── Hero ─────────────────────────────────────── */}
                    <section className="max-w-6xl mx-auto px-6 pt-16 pb-10 text-center">
                        <AnimateIn variants={fadeUpVariants}>
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/8 mb-6">
                                <DollarSign size={12} className="text-emerald-400" />
                                <span className="text-emerald-400 text-xs font-black uppercase tracking-widest">Simple, transparent pricing</span>
                            </div>
                            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tighter leading-[0.88] mb-6">
                                Pay per ticket.<br />
                                <span className="text-emerald-400">Nothing else.</span>
                            </h1>
                            <p className="text-pub-txt text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed mb-3">
                                No monthly fees. No setup costs. No contracts. SeatEh charges a flat platform fee
                                only when you sell a ticket — so your costs scale with your revenue.
                            </p>
                            <p className="text-pub-sub text-sm max-w-xl mx-auto">
                                All prices in Canadian dollars (CAD). Payment gateway fees apply separately.
                            </p>
                        </AnimateIn>
                    </section>

                    {/* ── Pricing Cards ──────────────────────────── */}
                    <section className="max-w-5xl mx-auto px-6 pb-20" aria-label="Pricing plans">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">

                            {/* Seat Selection */}
                            <AnimateIn variants={slideLeftVariants} delay={0.05}>
                                <div className="relative rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/8 to-pub-panel/40 p-8 flex flex-col h-full overflow-hidden">
                                    {/* Glow accent */}
                                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent" />
                                    <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none" />

                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                                            <LayoutGrid size={18} className="text-emerald-400" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Seat Selection</p>
                                            <p className="text-xs text-pub-sub">Assigned seating with venue maps</p>
                                        </div>
                                    </div>

                                    <div className="mb-6">
                                        <div className="flex items-end gap-2 mb-1">
                                            <span className="text-5xl font-black text-pub-hi tracking-tighter">$0.85</span>
                                            <span className="text-pub-sub text-sm mb-2">CAD / ticket</span>
                                        </div>
                                        <p className="text-xs text-pub-dim">Flat fee per ticket sold. No percentage cut.</p>
                                    </div>

                                    <div className="flex-1 space-y-2.5 mb-8">
                                        {seatSelectionFeatures.map(f => (
                                            <div key={f} className="flex items-start gap-2.5">
                                                <div className="w-4 h-4 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0 mt-0.5">
                                                    <Check size={9} className="text-emerald-400" strokeWidth={3} />
                                                </div>
                                                <span className="text-sm text-pub-txt">{f}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <Link
                                        href="/register"
                                        className="flex items-center justify-center gap-2 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm uppercase tracking-wider transition-colors shadow-lg shadow-emerald-500/15"
                                    >
                                        Start for free <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </AnimateIn>

                            {/* Ticket-Only */}
                            <AnimateIn variants={slideRightVariants} delay={0.05}>
                                <div className="relative rounded-2xl border border-violet-500/25 bg-gradient-to-b from-violet-500/6 to-pub-panel/40 p-8 flex flex-col h-full overflow-hidden">
                                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />
                                    <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-violet-500/5 blur-3xl pointer-events-none" />

                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center shrink-0">
                                            <Ticket size={18} className="text-violet-400" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-violet-400">Ticket-Only</p>
                                            <p className="text-xs text-pub-sub">General admission & multi-type sales</p>
                                        </div>
                                    </div>

                                    <div className="mb-6">
                                        <div className="flex items-end gap-2 mb-1">
                                            <span className="text-5xl font-black text-pub-hi tracking-tighter">$0.75</span>
                                            <span className="text-pub-sub text-sm mb-2">CAD / ticket</span>
                                        </div>
                                        <p className="text-xs text-pub-dim">Flat fee per ticket sold. No percentage cut.</p>
                                    </div>

                                    <div className="flex-1 space-y-2.5 mb-8">
                                        {ticketOnlyFeatures.map(f => (
                                            <div key={f} className="flex items-start gap-2.5">
                                                <div className="w-4 h-4 rounded-full bg-violet-500/15 flex items-center justify-center shrink-0 mt-0.5">
                                                    <Check size={9} className="text-violet-400" strokeWidth={3} />
                                                </div>
                                                <span className="text-sm text-pub-txt">{f}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <Link
                                        href="/register"
                                        className="flex items-center justify-center gap-2 h-12 rounded-xl border border-violet-500/40 bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 font-black text-sm uppercase tracking-wider transition-colors"
                                    >
                                        Start for free <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </AnimateIn>
                        </div>

                        {/* Free event callout */}
                        <AnimateIn variants={fadeUpVariants} delay={0.1}>
                            <div className="mt-5 rounded-xl border border-pub-edge bg-pub-panel/30 px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                                <div className="flex items-center gap-3">
                                    <Zap size={16} className="text-emerald-500 shrink-0" />
                                    <div>
                                        <p className="text-sm font-black text-pub-hi">Free events are always free</p>
                                        <p className="text-xs text-pub-sub mt-0.5">No platform fee, no payment gateway. Attendees confirm via OTP email — zero cost to you.</p>
                                    </div>
                                </div>
                                <Link href="/register" className="shrink-0 text-xs font-black text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1.5 whitespace-nowrap">
                                    Create a free event <ArrowRight size={12} />
                                </Link>
                            </div>
                        </AnimateIn>
                    </section>

                    {/* ── Payment Gateway Fees ───────────────────── */}
                    <section className="bg-[#09090b] border-y border-pub-edge/60 py-20 px-6" aria-label="Payment gateway fees">
                        <div className="max-w-6xl mx-auto">

                            <AnimateIn variants={fadeUpVariants}>
                                <div className="max-w-2xl mb-12">
                                    <div className="flex items-center gap-2 mb-4">
                                        <CreditCard size={16} className="text-emerald-500" />
                                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-pub-sub">Payment processing</p>
                                    </div>
                                    <h2 className="text-3xl sm:text-4xl font-black tracking-tighter leading-tight mb-4">
                                        Your gateway.<br />
                                        <span className="text-emerald-400">Your rates.</span>
                                    </h2>
                                    <p className="text-pub-txt leading-relaxed">
                                        SeatEh does not process payments — you connect your own payment gateway.
                                        Gateway fees go directly to your provider, not to SeatEh. You keep full control
                                        of your merchant account and payouts.
                                    </p>
                                </div>
                            </AnimateIn>

                            <StaggerIn className="grid grid-cols-1 sm:grid-cols-3 gap-5" stagger={0.08} delayStart={0.05}>
                                {paymentGateways.map(({ name, rate, detail, popular, color }) => (
                                    <StaggerItem key={name}>
                                        <div className={`relative rounded-xl border p-6 h-full flex flex-col ${
                                            popular
                                                ? 'border-violet-500/30 bg-violet-500/5'
                                                : 'border-pub-edge bg-pub-panel/30'
                                        }`}>
                                            {popular && (
                                                <span className="absolute -top-3 left-4 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300">
                                                    Most used
                                                </span>
                                            )}
                                            <p className="text-sm font-black text-pub-hi mb-1">{name}</p>
                                            <p className={`text-2xl font-black tracking-tight mb-3 ${
                                                color === 'violet' ? 'text-violet-300' :
                                                color === 'blue' ? 'text-blue-300' : 'text-emerald-300'
                                            }`}>{rate}</p>
                                            <p className="text-xs text-pub-sub leading-relaxed flex-1">{detail}</p>
                                            <p className="text-[10px] text-pub-dim mt-3 pt-3 border-t border-pub-edge/60">
                                                Per successful transaction · Set by {name}
                                            </p>
                                        </div>
                                    </StaggerItem>
                                ))}
                            </StaggerIn>

                            <AnimateIn variants={fadeUpVariants} delay={0.1}>
                                <div className="mt-6 flex items-start gap-2.5 p-4 rounded-xl border border-pub-edge/60 bg-pub-ink/40">
                                    <Info size={14} className="text-pub-dim shrink-0 mt-0.5" />
                                    <p className="text-xs text-pub-sub leading-relaxed">
                                        Payment gateway fees shown are standard published rates and are subject to change by the processor.
                                        Volume discounts may be available directly from your provider. SeatEh has no affiliation with
                                        Stripe, PayPal, or Square — these are independent services you connect to your SeatEh account.
                                    </p>
                                </div>
                            </AnimateIn>
                        </div>
                    </section>

                    {/* ── Cost Examples ─────────────────────────── */}
                    <section className="max-w-6xl mx-auto px-6 py-20" aria-label="Pricing examples">
                        <AnimateIn variants={slideLeftVariants}>
                            <div className="flex items-center gap-2 mb-4">
                                <DollarSign size={16} className="text-emerald-500" />
                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-pub-sub">Real-world examples</p>
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-black tracking-tighter leading-tight mb-3">
                                See what you actually keep
                            </h2>
                            <p className="text-pub-txt mb-10 max-w-xl leading-relaxed">
                                Below are example breakdowns showing SeatEh platform fees and Stripe payment processing.
                                Adjust your own numbers — the math is always the same.
                            </p>
                        </AnimateIn>

                        <StaggerIn className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" stagger={0.08} delayStart={0.05}>
                            <StaggerItem>
                                <CostExample label="50-seat theatre show" tickets={50} price={25} type="seated" />
                            </StaggerItem>
                            <StaggerItem>
                                <CostExample label="200-seat concert" tickets={200} price={45} type="seated" />
                            </StaggerItem>
                            <StaggerItem>
                                <CostExample label="100-person GA event" tickets={100} price={30} type="ticket" />
                            </StaggerItem>
                            <StaggerItem>
                                <CostExample label="500-ticket festival" tickets={500} price={20} type="ticket" />
                            </StaggerItem>
                        </StaggerIn>

                        <AnimateIn variants={fadeUpVariants} delay={0.1}>
                            <p className="text-[11px] text-pub-dim mt-5 text-center leading-relaxed max-w-2xl mx-auto">
                                Examples use Stripe standard rates (2.9% + $0.30 per transaction) applied to the full order total.
                                Actual amounts will vary based on your gateway, ticket price, and order volume.
                            </p>
                        </AnimateIn>
                    </section>

                    {/* ── Why SeatEh Pricing ──────────────────────── */}
                    <section className="bg-[#09090b] border-y border-pub-edge/60 py-20 px-6" aria-label="Why SeatEh pricing">
                        <div className="max-w-6xl mx-auto">
                            <AnimateIn variants={fadeUpVariants}>
                                <h2 className="text-3xl sm:text-4xl font-black tracking-tighter leading-tight text-center mb-3">
                                    Why flat fees?
                                </h2>
                                <p className="text-pub-txt text-center max-w-xl mx-auto mb-14 leading-relaxed">
                                    Most ticketing platforms take 5–15% of your revenue. We think that's wrong —
                                    your revenue belongs to you.
                                </p>
                            </AnimateIn>

                            <StaggerIn className="grid grid-cols-1 sm:grid-cols-3 gap-6" stagger={0.09} delayStart={0.05}>
                                {[
                                    {
                                        icon: Shield,
                                        title: 'Predictable costs',
                                        body: 'Know exactly what you\'ll pay before you publish. A $25 ticket always costs you $0.85 in platform fees — whether you sell 10 or 10,000.',
                                        color: 'emerald',
                                    },
                                    {
                                        icon: Zap,
                                        title: 'Scales with you',
                                        body: 'Higher ticket prices don\'t mean higher platform fees. Sell a $200 ticket or a $10 ticket — the platform fee is the same.',
                                        color: 'violet',
                                    },
                                    {
                                        icon: DollarSign,
                                        title: 'You own your revenue',
                                        body: 'Connect your own Stripe or payment account. Funds flow directly to you — SeatEh never touches or holds your money.',
                                        color: 'blue',
                                    },
                                ].map(({ icon: Icon, title, body, color }) => (
                                    <StaggerItem key={title}>
                                        <div className="rounded-xl border border-pub-edge bg-pub-panel/30 p-6 h-full">
                                            <div className={`w-10 h-10 rounded-xl mb-4 flex items-center justify-center ${
                                                color === 'emerald' ? 'bg-emerald-500/10 border border-emerald-500/20' :
                                                color === 'violet' ? 'bg-violet-500/10 border border-violet-500/20' :
                                                'bg-blue-500/10 border border-blue-500/20'
                                            }`}>
                                                <Icon size={16} className={
                                                    color === 'emerald' ? 'text-emerald-400' :
                                                    color === 'violet' ? 'text-violet-400' : 'text-blue-400'
                                                } />
                                            </div>
                                            <p className="text-sm font-black text-pub-hi mb-2">{title}</p>
                                            <p className="text-sm text-pub-sub leading-relaxed">{body}</p>
                                        </div>
                                    </StaggerItem>
                                ))}
                            </StaggerIn>
                        </div>
                    </section>

                    {/* ── FAQ ───────────────────────────────────── */}
                    <section className="max-w-3xl mx-auto px-6 py-20" aria-label="Frequently asked questions about pricing">
                        <AnimateIn variants={fadeUpVariants}>
                            <div className="flex items-center gap-2 mb-4 justify-center">
                                <HelpCircle size={16} className="text-emerald-500" />
                                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-pub-sub">Common questions</p>
                            </div>
                            <h2 className="text-3xl font-black tracking-tighter text-center mb-10">
                                Pricing FAQ
                            </h2>
                        </AnimateIn>

                        <StaggerIn className="space-y-3" stagger={0.06} delayStart={0.05}>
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

                    {/* ── CTA ───────────────────────────────────── */}
                    <section className="max-w-6xl mx-auto px-6 pb-24" aria-label="Get started">
                        <AnimateIn variants={scaleInVariants}>
                            <div className="relative rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/40 via-pub-panel/40 to-pub-panel/20 p-12 text-center overflow-hidden">
                                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.1),transparent_70%)] pointer-events-none" />
                                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
                                <div className="relative">
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500 mb-4">Ready to start selling?</p>
                                    <h2 className="text-4xl sm:text-5xl font-black tracking-tighter leading-[0.9] mb-5">
                                        Create your account.<br />
                                        <span className="text-emerald-400">Sell your first ticket.</span>
                                    </h2>
                                    <p className="text-pub-txt max-w-lg mx-auto leading-relaxed mb-8">
                                        No credit card required to sign up. Your first event can be live in minutes —
                                        free events cost nothing, and paid events only incur fees when you sell.
                                    </p>
                                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                                        <Link
                                            href="/register"
                                            className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20"
                                        >
                                            Create free account <ArrowRight size={14} />
                                        </Link>
                                        <Link
                                            href="/events"
                                            className="flex items-center gap-2 px-8 py-3.5 rounded-xl border border-pub-edge hover:border-pub-edge-lt text-pub-txt hover:text-pub-hi font-bold text-sm transition-all"
                                        >
                                            Browse events
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </AnimateIn>
                    </section>

                    {/* ── SEO text block ────────────────────────── */}
                    <section className="border-t border-pub-edge/60 bg-pub-ink/30 py-14 px-6" aria-label="About SeatEh pricing">
                        <div className="max-w-4xl mx-auto">
                            <AnimateIn variants={fadeUpVariants}>
                                <h2 className="text-lg font-black text-pub-hi mb-4">
                                    Transparent Event Ticketing Fees for Canadian Organizers
                                </h2>
                                <div className="space-y-4 text-sm text-pub-sub leading-relaxed">
                                    <p>
                                        SeatEh is built on a simple belief: event organizers should know exactly what they'll pay
                                        before they publish a single ticket. That's why we charge a flat per-ticket platform fee —
                                        CAD $0.85 for seat selection events and CAD $0.75 for ticket-only events — with no monthly
                                        subscription, no setup fees, no percentage-of-revenue cuts, and no hidden charges.
                                    </p>
                                    <p>
                                        For Canadian theatres, concert venues, sports clubs, schools, festivals, churches, and
                                        community organizations, predictable costs matter. Whether you're selling 20 tickets to a
                                        fundraising dinner or 2,000 tickets to a summer festival, SeatEh's pricing stays flat.
                                        A $15 general-admission ticket costs you $0.75 in platform fees. A $150 VIP seat costs
                                        the same $0.85. That's the deal — no surprises.
                                    </p>
                                    <p>
                                        Payment processing fees are charged separately by your chosen gateway (Stripe, PayPal,
                                        Square, or others) and are entirely independent of SeatEh. SeatEh does not hold or process
                                        payments — your revenue flows directly into your own merchant account. This means you have
                                        full control over your funds and payouts from day one.
                                    </p>
                                    <p>
                                        Free events on SeatEh — community gatherings, charity events, open houses — use our OTP
                                        email confirmation flow and incur zero fees. There's no payment gateway required and no
                                        SeatEh platform fee. It's completely free to run a free event.
                                    </p>
                                    <p>
                                        SeatEh is proudly built for Canadian event organizers. Our pricing is in Canadian dollars,
                                        our platform is built for Canadian audiences, and our support is here to help you succeed.{' '}
                                        <Link href="/register" className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2">
                                            Create your free SeatEh account
                                        </Link>{' '}
                                        and start selling tickets today — no credit card required to sign up.
                                    </p>
                                </div>
                            </AnimateIn>
                        </div>
                    </section>
                </main>

                <Footer />
            </div>
        </>
    );
}
