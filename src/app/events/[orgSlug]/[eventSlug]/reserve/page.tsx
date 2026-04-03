import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import SeatingMap from '@/components/SeatingMap';
import TicketTypesPricing from '@/components/TicketTypesPricing';
import TicketOnlyReserve from '@/components/TicketOnlyReserve';
import { normaliseTicketConfig } from '@/lib/ticketConfig';
import Footer from '@/components/Footer';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PageParams {
    orgSlug: string;
    eventSlug: string;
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

export default async function ReservePage({ params }: { params: PageParams }) {
    const { orgSlug, eventSlug } = params;

    const [event, requiredFaqs] = await Promise.all([
        prisma.event.findFirst({
            where: { slug: eventSlug },
            include: {
                organization: {
                    include: {
                        paymentGateways: {
                            where: { isDefault: true },
                            select: { id: true },
                            take: 1,
                        },
                    },
                },
                location: true,
                paymentGateway: { select: { id: true } },
            },
        }) as any,
        prisma.faqTemplate.findMany({
            where: { required: true },
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }).catch(() => []),
    ]);

    if (!event || event.organization?.slug !== orgSlug) {
        notFound();
    }

    const typedEvent = event as any;
    const eventType: string = typedEvent.eventType || 'SEAT_SELECTION';

    // Merge required FAQ templates + event-specific FAQ items
    const eventFaqItems = (typedEvent.faqItems as { question: string; answer: string; icon?: string | null }[]) || [];
    const requiredFaqsMapped = requiredFaqs.map((f: any) => ({ question: f.question, answer: f.answer, icon: f.icon as string | null | undefined }));
    const requiredQuestions = new Set(requiredFaqsMapped.map((f: any) => f.question.toLowerCase()));
    const mergedFaqItems = [...requiredFaqsMapped, ...eventFaqItems.filter((f: any) => !requiredQuestions.has(f.question.toLowerCase()))];
    const sections = (event.location?.sections as any[]) || [];
    const startDate = new Date(event.startDate);

    // Resolve effective tax rate
    let taxRatePercent = 0;
    if (typedEvent.taxProvinceCode && typedEvent.taxPaidBy === 'ATTENDEE') {
        try {
            const taxRow = await prisma.$queryRaw<{ total_rate: number }[]>`
                SELECT total_rate FROM tax_rates WHERE province_code = ${typedEvent.taxProvinceCode} LIMIT 1
            `;
            taxRatePercent = taxRow[0]?.total_rate ?? 0;
        } catch { /* treat as 0 */ }
    }

    const feeConfig = {
        feePaidBy: (typedEvent.feePaidBy as string) ?? 'ATTENDEE',
        taxPaidBy: (typedEvent.taxPaidBy as string) ?? 'ATTENDEE',
        taxProvinceCode: (typedEvent.taxProvinceCode as string | null) ?? null,
        taxRatePercent,
    };

    // Determine if payment gateway is configured.
    // Check event-specific gateway first, then fall back to the org's default.
    const hasGateway = event.isFree
        ? true
        : !!(event.paymentGateway ?? event.organization?.paymentGateways?.[0]);

    const backButton = (
        <Button
            asChild
            variant="outline"
            className="group relative p-0 h-auto overflow-hidden bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 rounded-2xl transition-all duration-300 shadow-xl shadow-emerald-500/5"
        >
            <Link href={`/events/${orgSlug}/${eventSlug}`} className="flex items-center gap-3 px-4 h-10 w-full">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 text-black group-hover:scale-110 transition-transform duration-300">
                    <ArrowLeft size={12} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-white italic">More Details</span>
            </Link>
        </Button>
    );

    // ── TICKET_ONLY flow ──────────────────────────────────────────────────────
    if (eventType === 'TICKET_ONLY') {
        const ticketConfig = normaliseTicketConfig(typedEvent.ticketTypes);

        // Compute sold counts per ticket type from completed orders
        const completedOrders = await prisma.order.findMany({
            where: {
                eventId: event.id,
                status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] },
            },
            select: { ticketSelections: true } as any,
        }) as any[];

        const soldCounts: Record<string, number> = {};
        completedOrders.forEach((order: any) => {
            const sels = order.ticketSelections as { name: string; quantity: number }[] | null;
            sels?.forEach(sel => {
                soldCounts[sel.name] = (soldCounts[sel.name] || 0) + sel.quantity;
            });
        });

        return (
            <div className="min-h-screen bg-black text-white">
                <main className="max-w-7xl mx-auto px-4 py-8">
                    <div className="flex flex-col items-center gap-10">
                        <div className="w-full max-w-lg flex flex-col items-center gap-6">
                            <div className="flex flex-col items-center gap-2 text-center">
                                <h1 className="text-3xl sm:text-5xl font-black tracking-tighter leading-none">
                                    {event.name}
                                </h1>
                                <p className="text-sm text-gray-400 font-medium">
                                    {formatDate(startDate, event.timezone)}
                                </p>
                            </div>
                            {backButton}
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
                            feeConfig={feeConfig}
                        />
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    // ── SEAT_SELECTION flow (existing) ────────────────────────────────────────
    return (
        <div className="min-h-screen bg-black text-white">
            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex flex-col items-center gap-12">
                    <div className="w-full max-w-2xl flex flex-col items-center gap-8">
                        <div className="flex flex-col items-center gap-2 text-center">
                            <h1 className="text-3xl sm:text-5xl font-black tracking-tighter leading-none">
                                {event.name}
                            </h1>
                            <p className="text-sm text-gray-400 font-medium">
                                {formatDate(startDate, event.timezone)}
                            </p>
                        </div>
                        {backButton}
                    </div>

                    <div className="w-full max-w-md">
                        <TicketTypesPricing sections={sections} />
                    </div>
                    <div className="w-full">
                        <SeatingMap eventId={event.id} faqs={mergedFaqItems} refundable={typedEvent.refundable} feeConfig={feeConfig} />
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
