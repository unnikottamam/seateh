import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import SeatingMap from '@/components/SeatingMap';
import TicketTypesPricing from '@/components/TicketTypesPricing';
import TicketOnlyReserve from '@/components/TicketOnlyReserve';
import { normaliseTicketConfig } from '@/lib/ticketConfig';
import TicketOnlyMobileSheet from '@/components/TicketOnlyMobileSheet';
import { Calendar, MapPin, Ticket, ShieldCheck, ArrowLeft, Clock, HelpCircle, Info, Users, Shield, CreditCard, AlertCircle, CheckCircle, Ban, Camera, Music, Star, Gift, Phone, Baby, Car, Lock } from 'lucide-react';

const FAQ_ICON_MAP: Record<string, any> = {
    HelpCircle, Info, Calendar, Clock, MapPin, Ticket, Users, Shield,
    CreditCard, AlertCircle, CheckCircle, Ban, Camera, Music, Star, Gift,
    Phone, Baby, Car,
};

function FaqIcon({ name, size = 16, className }: { name?: string | null; size?: number; className?: string }) {
    const Icon = (name && FAQ_ICON_MAP[name]) || HelpCircle;
    return <Icon size={size} className={className} />;
}
import Link from 'next/link';
import { type Metadata } from 'next';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import VideoPlayerModal from '@/components/VideoPlayerModal';
import { Button } from '@/components/ui/button';
import Footer from '@/components/Footer';
import PublicHeader from '@/components/PublicHeader';
import { AnimateIn, StaggerIn, StaggerItem, fadeUpVariants, slideLeftVariants, slideRightVariants, scaleInVariants } from '@/components/ui/AnimateIn';
import { marked } from 'marked';
import EventShareButtons from '@/components/EventShareButtons';

export const dynamic = 'force-dynamic';

interface PageParams {
    orgSlug: string
    eventSlug: string
}

function formatDate(date: Date, timezone: string) {
    return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: timezone
    }).format(date);
}

function formatTime(date: Date, timezone: string) {
    return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timezone
    }).format(date);
}

function formatTimezone(date: Date, timezone: string) {
    // Get the short timezone name (e.g., "PST", "PDT", "EST")
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        timeZoneName: 'short'
    }).formatToParts(date);
    return parts.find(p => p.type === 'timeZoneName')?.value || timezone;
}

function getOptimizedCloudinaryUrl(url: string) {
    if (!url || !url.includes('cloudinary.com')) return url;
    return url;
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
    const { orgSlug, eventSlug } = params;
    const event = await prisma.event.findFirst({
        where: { slug: eventSlug, status: 'PUBLISHED' },
        include: { organization: true },
    });

    if (!event || event.organization?.slug !== orgSlug) {
        return { title: 'Event Not Found | SeatEh' };
    }

    const eventDateStr = new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: event.timezone
    }).format(new Date(event.startDate));

    return {
        title: `${event.name} Tickets — ${event.organization.name} | SeatEh`,
        description: `Book your seats for ${event.name} on ${eventDateStr}. Secure checkout and instant PDF tickets.`,
        openGraph: {
            title: event.name,
            description: `Join us for ${event.name}. Secure your tickets raw!`,
            type: 'website',
        },
    };
}

async function getEventData(orgSlug: string, eventSlug: string) {
    try {
        const [event, requiredFaqs] = await Promise.all([
            prisma.event.findFirst({
                where: { slug: eventSlug },
                include: {
                    organization: true,
                    location: true,
                    paymentGateway: { select: { id: true } },
                },
            }),
            prisma.faqTemplate.findMany({
                where: { required: true },
                orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
            }).catch(() => []),
        ]);

        if (!event || event.organization?.slug !== orgSlug) return null;
        return { event, requiredFaqs };
    } catch {
        return null;
    }
}

export default async function EventPage({ params }: { params: PageParams }) {
    const { orgSlug, eventSlug } = params;
    const result = await getEventData(orgSlug, eventSlug);

    if (!result) notFound();
    const { event, requiredFaqs } = result;

    const isCancelled = event.status !== 'PUBLISHED';
    const isPast = !isCancelled && new Date() > new Date(event.startDate);

    if (isCancelled || isPast) {
        return (
            <div className="min-h-screen bg-[#060606] text-white flex flex-col">
                <header className="border-b border-white/5 bg-black/40 backdrop-blur-md px-6">
                    <div className="max-w-6xl mx-auto h-16 flex items-center">
                        <Link href={`/events/${orgSlug}`} className="flex items-center gap-1.5 text-gray-500 hover:text-white transition-colors group">
                            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform shrink-0" />
                            <span className="text-xs text-gray-500 group-hover:text-white transition-colors">
                                All events by <span className="font-bold text-gray-300 group-hover:text-emerald-400 transition-colors">{event.organization?.name || 'Organizer'}</span>
                            </span>
                        </Link>
                    </div>
                </header>
                <main className="flex-1 flex items-center justify-center px-6 py-20">
                    <div className="max-w-lg w-full text-center space-y-8">
                        <div className="flex justify-center">
                            <div className={`w-20 h-20 rounded-3xl flex items-center justify-center border ${isCancelled ? 'bg-red-500/10 border-red-500/20' : 'bg-neutral-800/60 border-neutral-700'}`}>
                                {isCancelled
                                    ? <Ban size={36} className="text-red-400" />
                                    : <Clock size={36} className="text-gray-500" />
                                }
                            </div>
                        </div>
                        <div className="space-y-3">
                            <h1 className="text-3xl sm:text-4xl font-black tracking-tighter text-white">
                                {isCancelled ? 'Event Cancelled' : 'Event Has Ended'}
                            </h1>
                            <p className="text-gray-500 text-lg leading-relaxed">
                                {isCancelled
                                    ? `"${event.name}" has been cancelled. We're sorry for the inconvenience.`
                                    : `"${event.name}" has already taken place. Check out upcoming events below.`
                                }
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Link
                                href={`/events/${orgSlug}`}
                                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-black text-sm font-black uppercase tracking-widest hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
                            >
                                <Ticket size={15} fill="currentColor" />
                                {event.organization?.name} Events
                            </Link>
                            <Link
                                href="/events"
                                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-neutral-800 text-white text-sm font-black uppercase tracking-widest hover:bg-neutral-700 transition-colors border border-neutral-700"
                            >
                                <Calendar size={15} />
                                All Events
                            </Link>
                        </div>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const timezone = event.timezone;
    const sections = (event.location?.sections as any[]) || [];

    // Correctly check if same day in the target timezone
    const getYearMonthDay = (date: Date, tz: string) => {
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            timeZone: tz
        }).format(date);
    };

    const isSameDay = getYearMonthDay(startDate, timezone) === getYearMonthDay(endDate, timezone);
    const typedEvent = event as any;
    const eventType: string = typedEvent.eventType || 'SEAT_SELECTION';

    // Parse ticket config (v2)
    const ticketConfig = normaliseTicketConfig(typedEvent.ticketTypes);
    const ticketTypesConfig = ticketConfig.ticketTypes || [];
    const ticketCategories = ticketConfig.categories || [];

    // Minimum ticket price — from ticket types (TICKET_ONLY) or seating sections (SEAT_SELECTION)
    const getMinTypePrice = (tt: (typeof ticketTypesConfig)[0]) => {
        const prices = Object.values(tt.prices || {});
        return prices.length > 0 ? Math.min(...prices) : 0;
    };

    const minPrice = eventType === 'TICKET_ONLY'
        ? (ticketTypesConfig.length > 0 ? Math.min(...ticketTypesConfig.map(getMinTypePrice)) : null)
        : (sections.length > 0 ? Math.min(...sections.map((s: any) => s.price ?? 0)) : null);

    // Payment gateway availability
    const hasGateway = event.isFree ? true : !!(typedEvent.paymentGateway);

    // Sold counts per ticket type for TICKET_ONLY (needed for sidebar component)
    // PENDING orders are counted only within a 15-min TTL to prevent abandoned
    // checkouts from permanently blocking capacity.
    const PENDING_TTL_MS = 15 * 60 * 1000;
    let soldCounts: Record<string, number> = {};
    if (eventType === 'TICKET_ONLY') {
        const completedOrders = await prisma.order.findMany({
            where: {
                eventId: event.id,
                OR: [
                    { status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] } },
                    { status: 'PENDING', createdAt: { gte: new Date(Date.now() - PENDING_TTL_MS) } },
                ],
            },
            select: { ticketSelections: true } as any,
        }) as any[];
        completedOrders.forEach((order: any) => {
            const sels = order.ticketSelections as { name: string; quantity: number }[] | null;
            sels?.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity;
            });
        });
    }

    // Merge required FAQ templates + event-specific FAQ items (dedup by question)
    const eventFaqItems = (typedEvent.faqItems as { question: string; answer: string; icon?: string | null }[]) || [];
    const requiredFaqItems = requiredFaqs.map(f => ({ question: f.question, answer: f.answer, icon: (f as any).icon as string | null | undefined }));
    const requiredQuestions = new Set(requiredFaqItems.map(f => f.question.toLowerCase()));
    const extraEventFaqs = eventFaqItems.filter(f => !requiredQuestions.has(f.question.toLowerCase()));
    const mergedFaqItems = [...requiredFaqItems, ...extraEventFaqs];

    // Sales closed check — UTC comparison (ordersCloseAt is stored as UTC)
    const ordersClosed: boolean = typedEvent.ordersClosed === true;
    const ordersCloseAt: Date | null = typedEvent.ordersCloseAt ? new Date(typedEvent.ordersCloseAt) : null;
    const salesClosed = ordersClosed || (ordersCloseAt !== null && new Date() >= ordersCloseAt);

    return (
        <div className="min-h-screen bg-pub-bg text-pub-hi">
            <PublicHeader />

            <main className={`px-6 pb-8 ${event.image ? 'pt-4 lg:pt-8' : 'pt-8'}`}>
                {/* Back breadcrumb */}
                <AnimateIn variants={fadeUpVariants} className="max-w-6xl mx-auto mb-4">
                    <Link
                        href={`/events/${orgSlug}`}
                        className="inline-flex items-center gap-1.5 text-pub-dim hover:text-pub-hi transition-colors group text-xs"
                    >
                        <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform shrink-0" />
                        All events by <span className="font-bold text-pub-txt group-hover:text-emerald-400 transition-colors">{event.organization?.name || 'Organizer'}</span>
                    </Link>
                </AnimateIn>
                <div className="max-w-6xl mx-auto">
                    {/* Single grid — left col has all content, right col is sticky */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-10 gap-y-12">

                        {/* ── LEFT COLUMN ── */}
                        <div className="flex flex-col gap-8 lg:col-span-2">

                            {/* Event Poster */}
                            {event.image && (
                                <AnimateIn variants={scaleInVariants}>
                                    <div className="relative -mx-6 sm:mx-0 sm:w-[500px] aspect-[4/5] rounded-none sm:rounded-3xl overflow-hidden border-0 sm:border sm:border-white/5 shadow-2xl shadow-black/60 bg-neutral-900 group">
                                        <Image
                                            src={event.image}
                                            alt={event.name}
                                            fill
                                            sizes="(min-width: 640px) 340px, 100vw"
                                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                                            priority
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />
                                    </div>
                                </AnimateIn>
                            )}

                            {/* Title + video */}
                            <AnimateIn variants={fadeUpVariants} delay={event.image ? 0.05 : 0}>
                                <div className="space-y-3">
                                    <h1 className="text-3xl sm:text-4xl font-black tracking-tighter leading-tight">{event.name}</h1>
                                    {typedEvent.youtubeVideoUrl && (
                                        <div className="pt-1">
                                            <VideoPlayerModal videoUrl={typedEvent.youtubeVideoUrl} />
                                        </div>
                                    )}
                                </div>
                            </AnimateIn>

                            {/* Mobile: Ticket Types & Pricing info block — TICKET_ONLY only */}
                            {eventType === 'TICKET_ONLY' && ticketTypesConfig.length > 0 && (
                                <div className="lg:hidden space-y-2">
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Ticket Types & Pricing</span>
                                        <div className="flex-1 h-px bg-white/5" />
                                    </div>
                                    <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 overflow-hidden divide-y divide-neutral-800">
                                        {ticketTypesConfig.map((tt) => (
                                            <div key={tt.name}>
                                                <div className="px-4 py-2.5 bg-neutral-800/40 flex items-center justify-between gap-4">
                                                    <div>
                                                        <p className="text-sm font-black text-white">{tt.name}</p>
                                                        {tt.description && <p className="text-xs text-gray-500 mt-0.5">{tt.description}</p>}
                                                    </div>
                                                    {ticketCategories.length === 0 && (
                                                        <span className="text-emerald-400 font-black text-sm shrink-0">
                                                            {typedEvent.isFree || (tt.basePrice ?? 0) === 0 ? 'Free' : `$${tt.basePrice}`}
                                                        </span>
                                                    )}
                                                </div>
                                                {ticketCategories.map((cat) => {
                                                    const price = tt.prices?.[cat.label] ?? 0;
                                                    return (
                                                        <div key={cat.label} className="flex items-center justify-between px-5 py-2 border-t border-neutral-800/60">
                                                            <div>
                                                                <p className="text-xs font-bold text-gray-300">{cat.label}</p>
                                                                {cat.ageHint && <p className="text-[10px] text-gray-600 mt-0.5">{cat.ageHint}</p>}
                                                                {!cat.requiresSeat && (
                                                                    <p className="text-[10px] text-amber-400 font-bold mt-0.5">No separate seat needed</p>
                                                                )}
                                                            </div>
                                                            <span className="text-emerald-400 font-black text-sm shrink-0 ml-4">
                                                                {typedEvent.isFree || price === 0 ? 'Free' : `$${price}`}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Date / Location / Policy */}
                            <AnimateIn variants={fadeUpVariants} delay={0.1}>
                                <div className="flex flex-wrap items-start gap-8 text-sm">
                                    <div className="flex items-start gap-4 text-gray-400 group">
                                        <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-colors duration-300 shadow-lg shadow-emerald-500/5">
                                            <Calendar size={24} className="text-emerald-500" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500/50">Date & Time</span>
                                            <span className="font-bold text-lg text-white leading-tight">
                                                {formatDate(startDate, timezone)}
                                                {!isSameDay && ` — ${formatDate(endDate, timezone)}`}
                                            </span>
                                            <span className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                                                <Clock size={12} className="inline" />
                                                {formatTime(startDate, timezone)} – {formatTime(endDate, timezone)}
                                                <span className="px-2 py-0.5 rounded-full bg-white/5 text-[9px] uppercase tracking-widest font-black text-white/40">{formatTimezone(startDate, timezone)}</span>
                                            </span>
                                        </div>
                                    </div>

                                    {event.location && (
                                        <div className="flex items-start gap-4 text-gray-400 group">
                                            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-colors duration-300 shadow-lg shadow-emerald-500/5">
                                                <MapPin size={24} className="text-emerald-500" />
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500/50">Location</span>
                                                <span className="font-bold text-lg text-white leading-tight underline decoration-emerald-500/20 underline-offset-4">{event.location.name}</span>
                                                <div className="flex flex-col mt-0.5">
                                                    {(() => {
                                                        const loc = event.location as any;
                                                        const fullAddress = [loc.address, loc.city, loc.province, loc.postCode].filter(Boolean).join(', ');
                                                        return (
                                                            <>
                                                                <span className="text-xs text-gray-500 italic">{fullAddress || 'Venue Address'}</span>
                                                                <a
                                                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress || event.location!.name)}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-[10px] text-emerald-400 hover:text-emerald-300 font-black uppercase tracking-[0.1em] mt-1 transition-colors flex items-center gap-1"
                                                                >
                                                                    View on Google Maps →
                                                                </a>
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                </div>
                            </AnimateIn>

                            {/* Mobile: ticket types legend (SEAT_SELECTION only — TICKET_ONLY uses reserve page on mobile) */}
                            {eventType !== 'TICKET_ONLY' && (
                                <div className="lg:hidden">
                                    <TicketTypesPricing sections={sections} showLegend={false} />
                                </div>
                            )}

                            {/* Share buttons */}
                            <AnimateIn variants={fadeUpVariants} delay={0.12}>
                                <EventShareButtons
                                    url={`${process.env.NEXT_PUBLIC_APP_URL ?? ''}/events/${orgSlug}/${eventSlug}`}
                                    title={typedEvent.name}
                                    type="event"
                                />
                            </AnimateIn>

                            {/* Event Description */}
                            {typedEvent.description && (
                                <AnimateIn variants={fadeUpVariants}>
                                    <section>
                                        <div className="flex items-center gap-4 mb-8">
                                            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500">About this event</h2>
                                            <div className="flex-1 h-px bg-white/5" />
                                        </div>
                                        <div
                                            className="prose prose-invert prose-emerald max-w-none text-gray-400 leading-relaxed
                                        prose-h2:text-3xl prose-h2:font-black prose-h2:tracking-tighter prose-h2:text-white prose-h2:mb-6
                                        prose-h3:text-2xl prose-h3:font-extrabold prose-h3:tracking-tight prose-h3:text-white prose-h3:mb-4
                                        prose-h4:text-xl prose-h4:font-bold prose-h4:tracking-tight prose-h4:text-white prose-h4:mb-3
                                        prose-h5:text-lg prose-h5:font-semibold prose-h5:text-white prose-h5:mb-2
                                        prose-p:mb-6 prose-p:text-lg
                                        prose-strong:text-white prose-strong:font-bold
                                        [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-5 [&_ul]:space-y-1
                                        [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-5 [&_ol]:space-y-1
                                        [&_li]:text-gray-400 [&_li]:text-base [&_li]:leading-relaxed
                                        [&_li::marker]:text-emerald-500 [&_li::marker]:font-bold
                                        [&_blockquote]:border-l-2 [&_blockquote]:border-emerald-500/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-gray-500
                                        [&_a]:text-emerald-400 [&_a]:underline [&_a:hover]:text-emerald-300
                                        [&_hr]:border-white/5
                                        [&>*]:mb-6 [&>*:last-child]:mb-0"
                                            dangerouslySetInnerHTML={{ __html: marked.parse(typedEvent.description) as string }}
                                        />
                                    </section>
                                </AnimateIn>
                            )}

                            {/* Refund Policy + FAQ */}
                            <AnimateIn variants={fadeUpVariants}>
                            <section>
                                <div className="flex flex-col gap-3">
                                    {/* Refund policy card */}
                                    <div className={cn(
                                        "group rounded-2xl border p-5 transition-all duration-200",
                                        typedEvent.refundable
                                            ? "border-emerald-500/15 bg-gradient-to-br from-emerald-500/[0.06] to-transparent hover:border-emerald-500/35 hover:from-emerald-500/10"
                                            : "border-neutral-800 bg-neutral-900/40 hover:border-neutral-700"
                                    )}>
                                        <div className="flex items-start gap-3">
                                            <div className={cn(
                                                "shrink-0 w-8 h-8 rounded-xl border flex items-center justify-center mt-0.5 transition-colors",
                                                typedEvent.refundable
                                                    ? "bg-emerald-500/15 border-emerald-500/20 group-hover:bg-emerald-500/20"
                                                    : "bg-neutral-800 border-neutral-700 group-hover:bg-neutral-700"
                                            )}>
                                                <ShieldCheck size={14} className={typedEvent.refundable ? "text-emerald-400" : "text-gray-500"} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-black uppercase tracking-[0.15em] text-white mb-1.5 leading-tight">
                                                    {typedEvent.refundable ? "Refundable Tickets" : "Non-refundable Tickets"}
                                                </p>
                                                <p className="text-sm text-gray-400 leading-relaxed">
                                                    {typedEvent.refundable
                                                        ? "Refunds are available up to 24 hours before the event starts."
                                                        : "All sales are final. No refunds or exchanges for this event."}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* FAQ items */}
                                    <StaggerIn className="flex flex-col gap-3" stagger={0.07} delayStart={0.05}>
                                        {mergedFaqItems.map((item, i) => (
                                            <StaggerItem key={i}>
                                                <div className="group rounded-2xl border border-emerald-500/15 bg-gradient-to-br from-emerald-500/[0.06] to-transparent p-5 hover:border-emerald-500/35 hover:from-emerald-500/10 transition-all duration-200">
                                                    <div className="flex items-start gap-3">
                                                        <div className="shrink-0 w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center mt-0.5 group-hover:bg-emerald-500/20 transition-colors">
                                                            <FaqIcon name={item.icon} size={14} className="text-emerald-400" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-black uppercase tracking-[0.15em] text-white mb-1.5 leading-tight">{item.question}</p>
                                                            <p className="text-sm text-gray-400 leading-relaxed">{item.answer}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </StaggerItem>
                                        ))}
                                    </StaggerIn>
                                </div>
                            </section>
                            </AnimateIn>
                        </div>

                        {/* ── RIGHT COLUMN — sticky ── */}
                        <AnimateIn variants={slideRightVariants} delay={0.15} className="hidden lg:block lg:col-span-1 sticky top-24 self-start">
                        <aside>
                            {eventType === 'TICKET_ONLY' ? (
                                <div className="space-y-3">
                                    {/* Select Tickets header */}
                                    <div className="flex items-center gap-2 px-1">
                                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                                            <Ticket size={13} className="text-emerald-400" />
                                            <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400">Select Tickets</span>
                                        </div>
                                    </div>
                                    <TicketOnlyReserve
                                        eventId={event.id}
                                        eventName={event.name}
                                        isFree={event.isFree}
                                        hasGateway={hasGateway}
                                        ticketConfig={ticketConfig}
                                        soldCounts={soldCounts}
                                        orgSlug={orgSlug}
                                        eventSlug={eventSlug}
                                        faqs={mergedFaqItems}
                                        refundable={typedEvent.refundable}
                                        compact
                                        salesClosed={salesClosed}
                                    />
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {salesClosed ? (
                                        <div className="flex flex-col items-center gap-3 p-5 rounded-2xl border border-rose-500/20 bg-rose-500/[0.05]">
                                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20">
                                                <Lock size={20} className="text-rose-400" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm font-black uppercase tracking-widest text-rose-400">Sales Closed</p>
                                                <p className="text-xs text-gray-500 mt-1">Ticket sales for this event have ended.</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <Button
                                            asChild
                                            className="w-full p-0 h-auto overflow-hidden rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all duration-300 shadow-xl shadow-emerald-600/20 border-none group"
                                        >
                                            <Link href={`/events/${orgSlug}/${eventSlug}/reserve`} className="flex items-center justify-center gap-3 px-4 h-14 w-full">
                                                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-emerald-600 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-black/10">
                                                    <Ticket size={14} fill="currentColor" />
                                                </div>
                                                <span className="text-sm font-black uppercase tracking-widest italic">
                                                    {typedEvent.isFree ? 'Get Tickets' : 'Buy Tickets'}
                                                </span>
                                            </Link>
                                        </Button>
                                    )}

                                    {minPrice !== null && !salesClosed && (
                                        <div className="flex items-baseline gap-1.5 px-1">
                                            <span className="text-xs text-gray-500 font-medium">Tickets starting from</span>
                                            <span className="text-lg font-black text-emerald-400">
                                                {typedEvent.isFree ? 'Free' : `$${minPrice}`}
                                            </span>
                                        </div>
                                    )}

                                    <TicketTypesPricing sections={sections} showLegend={false} />
                                </div>
                            )}
                        </aside>
                        </AnimateIn>
                    </div>
                </div>
            </main>

            {/* Mobile sticky bar */}
            <div className="fixed bottom-0 left-0 right-0 lg:hidden z-50 bg-[#060606]/95 backdrop-blur-md border-t border-white/10">
                <div className="flex items-center gap-4 px-4 py-3 max-w-7xl mx-auto">
                    {eventType === 'TICKET_ONLY' ? (
                        <TicketOnlyMobileSheet
                            eventId={event.id}
                            eventName={event.name}
                            isFree={event.isFree}
                            hasGateway={hasGateway}
                            ticketConfig={ticketConfig}
                            soldCounts={soldCounts}
                            orgSlug={orgSlug}
                            eventSlug={eventSlug}
                            salesClosed={salesClosed}
                        />
                    ) : (
                        <>
                            {!salesClosed && minPrice !== null && (
                                <div className="flex flex-col shrink-0">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">From</span>
                                    <span className="text-lg font-black text-emerald-400 leading-tight">
                                        {typedEvent.isFree ? 'Free' : `$${minPrice}`}
                                    </span>
                                </div>
                            )}
                            {salesClosed ? (
                                <div className="flex-1 flex items-center justify-center gap-2 h-12 rounded-xl border border-rose-500/20 bg-rose-500/[0.08]">
                                    <Lock size={14} className="text-rose-400" />
                                    <span className="text-sm font-black uppercase tracking-widest text-rose-400">Sales Closed</span>
                                </div>
                            ) : (
                                <Button
                                    asChild
                                    className="flex-1 p-0 h-auto overflow-hidden rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-lg shadow-emerald-600/20 border-none group"
                                >
                                    <Link href={`/events/${orgSlug}/${eventSlug}/reserve`} className="flex items-center justify-center gap-2.5 h-12 w-full">
                                        <div className="flex items-center justify-center w-7 h-7 rounded-full bg-white text-emerald-600 group-hover:scale-110 transition-transform shadow-md">
                                            <Ticket size={13} fill="currentColor" />
                                        </div>
                                        <span className="text-sm font-black uppercase tracking-widest italic">Buy Tickets</span>
                                    </Link>
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Brand Footer */}
            <Footer />
        </div>
    );
}
