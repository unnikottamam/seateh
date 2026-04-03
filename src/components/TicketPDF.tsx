import { Document, Page, Text, View, StyleSheet, Image, Font } from '@react-pdf/renderer';
import React from 'react';

Font.register({
    family: 'Inter',
    fonts: [
        { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf', fontWeight: 400 },
        { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf', fontWeight: 600 },
        { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYMZhrib2Bg-4.ttf', fontWeight: 700 },
    ]
});

const S = StyleSheet.create({
    page: {
        backgroundColor: '#f3f4f6',
        padding: 40,
        fontFamily: 'Inter',
    },

    // ── Page header ────────────────────────────────────────────────────────────
    pageHeader: {
        marginBottom: 28,
    },
    pageTitle: {
        fontSize: 26,
        fontWeight: 700,
        color: '#111827',
    },
    pageSubtitle: {
        fontSize: 11,
        color: '#6b7280',
        marginTop: 3,
    },

    // ── Ticket shell ───────────────────────────────────────────────────────────
    ticket: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 18,
        minHeight: 200,
        border: '1pt solid #e5e7eb',
    },

    // ── Accent strip (left edge) ───────────────────────────────────────────────
    accent: {
        width: 6,
        backgroundColor: '#10b981',
    },

    // ── Main content area ──────────────────────────────────────────────────────
    leftCol: {
        flex: 1,
        padding: 22,
        borderRight: '2pt dashed #e5e7eb',
        position: 'relative',
    },
    cutoutTop: {
        position: 'absolute',
        right: -12,
        top: -12,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f3f4f6',
        border: '1pt solid #e5e7eb',
    },
    cutoutBottom: {
        position: 'absolute',
        right: -12,
        bottom: -12,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f3f4f6',
        border: '1pt solid #e5e7eb',
    },

    admitBadge: {
        backgroundColor: '#f0fdf4',
        borderRadius: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        alignSelf: 'flex-start',
        marginBottom: 10,
    },
    admitText: {
        fontSize: 9,
        fontWeight: 700,
        color: '#16a34a',
        textTransform: 'uppercase',
        letterSpacing: 1.2,
    },

    eventName: {
        fontSize: 20,
        fontWeight: 700,
        color: '#111827',
        marginBottom: 14,
        lineHeight: 1.2,
    },

    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginTop: 2,
    },
    infoBlock: {
        minWidth: '45%',
        marginBottom: 10,
    },
    infoLabel: {
        fontSize: 8,
        color: '#9ca3af',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 3,
        fontWeight: 600,
    },
    infoValue: {
        fontSize: 11,
        color: '#1f2937',
        fontWeight: 600,
    },

    // Ticket type pill
    typePill: {
        marginTop: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    typePillBadge: {
        backgroundColor: '#ecfdf5',
        borderRadius: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
        border: '1pt solid #a7f3d0',
    },
    typePillText: {
        fontSize: 11,
        fontWeight: 700,
        color: '#065f46',
    },
    typePillSub: {
        fontSize: 10,
        color: '#6b7280',
    },

    // ── Right stub (QR + seat/ticket info) ────────────────────────────────────
    rightCol: {
        width: 140,
        backgroundColor: '#fafafa',
        padding: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    qrCode: {
        width: 90,
        height: 90,
        marginBottom: 10,
    },
    stubPrimary: {
        fontSize: 15,
        fontWeight: 700,
        color: '#10b981',
        textAlign: 'center',
    },
    stubSecondary: {
        fontSize: 9,
        color: '#6b7280',
        textAlign: 'center',
        marginTop: 2,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
    },
    stubPrice: {
        marginTop: 8,
        fontSize: 12,
        fontWeight: 700,
        color: '#374151',
        textAlign: 'center',
    },
    stubOrderId: {
        marginTop: 4,
        fontSize: 8,
        color: '#9ca3af',
        textAlign: 'center',
    },

    // Lap seat badge
    lapBadge: {
        marginTop: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        backgroundColor: '#451a03',
        borderRadius: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        border: '1pt solid #92400e',
    },
    lapBadgeText: {
        fontSize: 8,
        fontWeight: 700,
        color: '#f59e0b',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },

    // ── Pricing summary ────────────────────────────────────────────────────────
    priceBox: {
        marginTop: 24,
        borderRadius: 8,
        border: '1pt solid #e5e7eb',
        backgroundColor: '#ffffff',
        overflow: 'hidden',
    },
    priceBoxHeader: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderBottom: '1pt solid #e5e7eb',
        backgroundColor: '#f9fafb',
    },
    priceBoxHeaderText: {
        fontSize: 8,
        fontWeight: 700,
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 6,
    },
    priceRowLabel: {
        fontSize: 10,
        color: '#6b7280',
    },
    priceRowValue: {
        fontSize: 10,
        color: '#374151',
        fontWeight: 600,
    },
    priceDivider: {
        borderTop: '1pt solid #e5e7eb',
        marginHorizontal: 16,
    },
    priceTotalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    priceTotalLabel: {
        fontSize: 11,
        fontWeight: 700,
        color: '#111827',
    },
    priceTotalValue: {
        fontSize: 11,
        fontWeight: 700,
        color: '#10b981',
    },
    priceIncludedText: {
        fontSize: 9,
        color: '#10b981',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },

    // Lap policy notice
    lapPolicy: {
        marginTop: 24,
        borderRadius: 8,
        border: '1pt solid #92400e',
        backgroundColor: '#1c1007',
        padding: 16,
    },
    lapPolicyTitle: {
        fontSize: 9,
        fontWeight: 700,
        color: '#f59e0b',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 6,
    },
    lapPolicyBody: {
        fontSize: 9,
        color: '#d97706',
        lineHeight: 1.6,
    },
    lapPolicyWarning: {
        fontSize: 8,
        color: '#92400e',
        lineHeight: 1.5,
        marginTop: 6,
    },
});

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatDate(eventDate: any, eventEndDate: any, tz: string): string {
    const s = eventDate ? new Date(eventDate) : null;
    const e = eventEndDate ? new Date(eventEndDate) : null;
    if (!s) return 'TBA';
    try {
        const dateOpts: any = { month: 'short', day: 'numeric', year: 'numeric', timeZone: tz };
        const timeOpts: any = { hour: '2-digit', minute: '2-digit', timeZone: tz };
        const dateStr = new Intl.DateTimeFormat('en-US', dateOpts).format(s);
        const startTime = new Intl.DateTimeFormat('en-US', timeOpts).format(s);
        const tzLabel = tz.split('/').pop()?.replace('_', ' ') ?? tz;
        if (e && s.toDateString() === e.toDateString()) {
            const endTime = new Intl.DateTimeFormat('en-US', timeOpts).format(e);
            return `${dateStr}, ${startTime} – ${endTime} (${tzLabel})`;
        }
        if (e) {
            const endDate = new Intl.DateTimeFormat('en-US', dateOpts).format(e);
            const endTime = new Intl.DateTimeFormat('en-US', timeOpts).format(e);
            return `${dateStr} ${startTime} – ${endDate} ${endTime} (${tzLabel})`;
        }
        return `${dateStr}, ${startTime} (${tzLabel})`;
    } catch {
        return s.toLocaleString();
    }
}

// ── Shared ticket shell ────────────────────────────────────────────────────────

interface TicketShellProps {
    eventName: string;
    dateDisplay: string;
    venue: string;
    orderId: string;
    leftContent: React.ReactNode;
    stubTopLine: string;
    stubTopLabel: string;
    stubPrice: string;
    qrData: string;
}

function TicketShell({ eventName, dateDisplay, venue, orderId, leftContent, stubTopLine, stubTopLabel, stubPrice, qrData }: TicketShellProps) {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`;
    return (
        <View style={S.ticket} wrap={false}>
            {/* Emerald accent strip */}
            <View style={S.accent} />

            {/* Left: details */}
            <View style={S.leftCol}>
                <View style={S.cutoutTop as any} />
                <View style={S.cutoutBottom as any} />

                <View style={S.admitBadge}>
                    <Text style={S.admitText}>Admit One</Text>
                </View>

                <Text style={S.eventName}>{eventName}</Text>

                <View style={S.infoGrid}>
                    <View style={S.infoBlock}>
                        <Text style={S.infoLabel}>Date & Time</Text>
                        <Text style={S.infoValue}>{dateDisplay}</Text>
                    </View>
                    <View style={S.infoBlock}>
                        <Text style={S.infoLabel}>Venue</Text>
                        <Text style={S.infoValue}>{venue}</Text>
                    </View>
                    <View style={S.infoBlock}>
                        <Text style={S.infoLabel}>Order ID</Text>
                        <Text style={S.infoValue}>{orderId.split('-')[0].toUpperCase()}</Text>
                    </View>
                </View>

                {leftContent}
            </View>

            {/* Right: QR + stub info */}
            <View style={S.rightCol}>
                <Image style={S.qrCode} src={qrUrl} />
                <Text style={S.stubPrimary}>{stubTopLine}</Text>
                <Text style={S.stubSecondary}>{stubTopLabel}</Text>
                <Text style={S.stubPrice}>{stubPrice}</Text>
                <Text style={S.stubOrderId}>#{orderId.split('-')[0].toUpperCase()}</Text>
            </View>
        </View>
    );
}

// ── Props ──────────────────────────────────────────────────────────────────────

export interface TicketPDFProps {
    order: {
        id: string;
        firstName: string;
        lastName: string;
        email?: string | null;
        seats?: {
            id: string;
            row: number;
            col: number;
            rowLabel?: string;
            colLabel?: string;
            level?: string;
            type: string;
            price: number;
        }[];
    };
    eventName: string;
    locationName?: string;
    eventDate: Date | string | null;
    eventEndDate?: Date | string | null;
    timezone?: string;
    ticketSelections?: {
        name: string;
        categoryLabel?: string;
        subType?: string;
        price: number;
        quantity: number;
        requiresSeat?: boolean;
    }[];
    subtotal?: number;
    platformFee?: number;
    taxAmount?: number;
    taxRatePercent?: number;
}

// ── Component ──────────────────────────────────────────────────────────────────

export const TicketPDF: React.FC<TicketPDFProps> = ({
    order,
    eventName,
    locationName,
    eventDate,
    eventEndDate,
    timezone,
    ticketSelections = [],
    subtotal,
    platformFee = 0,
    taxAmount = 0,
    taxRatePercent = 0,
}) => {
    const tz = timezone || 'UTC';
    const dateDisplay = formatDate(eventDate, eventEndDate, tz);
    const venue = locationName || 'See event details';
    const isTicketOnly = (!order.seats || order.seats.length === 0) && ticketSelections.length > 0;

    // For ticket-only: expand each selection by quantity into individual ticket entries
    const expandedTickets: { name: string; subType?: string; categoryLabel?: string; price: number; index: number; total: number; isLap: boolean }[] = [];
    if (isTicketOnly) {
        ticketSelections.forEach((sel) => {
            for (let i = 0; i < sel.quantity; i++) {
                expandedTickets.push({
                    name: sel.name,
                    subType: sel.subType,
                    categoryLabel: sel.categoryLabel,
                    price: sel.price,
                    index: i + 1,
                    total: sel.quantity,
                    isLap: sel.requiresSeat === false,
                });
            }
        });
    }
    const hasLapTickets = expandedTickets.some(t => t.isLap) || ticketSelections.some(s => s.requiresSeat === false);

    const totalTickets = isTicketOnly
        ? expandedTickets.length
        : (order.seats?.length || 0) + ticketSelections.filter(s => s.requiresSeat === false).reduce((acc, s) => acc + s.quantity, 0);

    return (
        <Document>
            <Page size="A4" style={S.page}>
                {/* Page header */}
                <View style={S.pageHeader}>
                    <Text style={S.pageTitle}>{isTicketOnly ? 'Your Tickets' : 'Your Tickets'}</Text>
                    <Text style={S.pageSubtitle}>Order #{order.id.split('-')[0].toUpperCase()} · {totalTickets} ticket{totalTickets !== 1 ? 's' : ''}</Text>
                    <Text style={S.pageSubtitle}>
                        Issued to {`${order.firstName} ${order.lastName}`.trim() || 'Guest'}{order.email ? ` · ${order.email}` : ''}
                    </Text>
                </View>

                {/* ── Ticket-only tickets ─────────────────────────────────────── */}
                {isTicketOnly && expandedTickets.map((t, idx) => {
                    const label = [t.name, t.subType || t.categoryLabel].filter(Boolean).join(' · ');
                    const qrData = `${order.id}-t${idx}`;
                    const stubLine = t.total > 1 ? `${t.index} / ${t.total}` : t.name;
                    const stubLabel = t.total > 1 ? t.name : 'Ticket';

                    return (
                        <TicketShell
                            key={idx}
                            eventName={eventName}
                            dateDisplay={dateDisplay}
                            venue={venue}
                            orderId={order.id}
                            qrData={qrData}
                            stubTopLine={stubLine}
                            stubTopLabel={stubLabel}
                            stubPrice={`$${t.price.toFixed(2)}`}
                            leftContent={
                                <View>
                                    <View style={S.typePill}>
                                        <View style={S.typePillBadge}>
                                            <Text style={S.typePillText}>{label}</Text>
                                        </View>
                                        {t.total > 1 && (
                                            <Text style={S.typePillSub}>Ticket {t.index} of {t.total}</Text>
                                        )}
                                    </View>
                                    {t.isLap && (
                                        <View style={S.lapBadge}>
                                            <Text style={S.lapBadgeText}>⚠ Lap Seat — Adult (18+) required</Text>
                                        </View>
                                    )}
                                </View>
                            }
                        />
                    );
                })}

                {/* ── Lap seat policy notice ──────────────────────────────────── */}
                {isTicketOnly && hasLapTickets && (
                    <View style={S.lapPolicy}>
                        <Text style={S.lapPolicyTitle}>⚠  Lap Seat Policy</Text>
                        <Text style={S.lapPolicyBody}>
                            Each lap ticket holder must be accompanied by one adult (18 years or older) who holds their own valid ticket. One adult may accommodate only one lap child per seat.
                        </Text>
                        <Text style={S.lapPolicyWarning}>
                            Entry may be denied if a 1:1 adult-to-lap-child ratio cannot be verified at the door. The ticket holder accepts full responsibility for compliance with this policy.
                        </Text>
                    </View>
                )}

                {/* ── Seated tickets ──────────────────────────────────────────── */}
                {!isTicketOnly && order.seats?.map((seat: any) => {
                    const qrData = `${order.id}-${seat.id}`;
                    const ticketType = [seat.type, seat.level].filter(Boolean).join(' / ');

                    return (
                        <TicketShell
                            key={seat.id}
                            eventName={eventName}
                            dateDisplay={dateDisplay}
                            venue={venue}
                            orderId={order.id}
                            qrData={qrData}
                            stubTopLine={seat.rowLabel ? `Row ${seat.rowLabel}` : `Row ${seat.row}`}
                            stubTopLabel="SEAT"
                            stubPrice={seat.price ? `$${seat.price.toFixed(2)}` : 'FREE'}
                            leftContent={
                                <View style={S.typePill}>
                                    <View style={S.typePillBadge}>
                                        <Text style={S.typePillText}>{seat.col}</Text>
                                    </View>
                                    <Text style={S.typePillSub}>{ticketType}</Text>
                                </View>
                            }
                        />
                    );
                })}

                {/* ── Lap Seats for Seat-based events ─────────────────────────── */}
                {!isTicketOnly && ticketSelections.some(s => s.requiresSeat === false) && ticketSelections.filter(s => s.requiresSeat === false).map((lapSel, idxOuter) => {
                    const entries = [];
                    for(let i = 0; i < lapSel.quantity; i++) {
                        const qrData = `${order.id}-lap-${idxOuter}-${i}`;
                        entries.push(
                            <TicketShell
                                key={`lap-${idxOuter}-${i}`}
                                eventName={eventName}
                                dateDisplay={dateDisplay}
                                venue={venue}
                                orderId={order.id}
                                qrData={qrData}
                                stubTopLine={lapSel.categoryLabel || 'Lap Seat'}
                                stubTopLabel="Ticket"
                                stubPrice={lapSel.price ? `$${lapSel.price.toFixed(2)}` : 'FREE'}
                                leftContent={
                                    <View>
                                        <View style={S.typePill}>
                                            <View style={S.typePillBadge}>
                                                <Text style={S.typePillText}>{lapSel.categoryLabel || 'Lap Seat'}</Text>
                                            </View>
                                            <Text style={S.typePillSub}>General Admission</Text>
                                        </View>
                                        <View style={S.lapBadge}>
                                            <Text style={S.lapBadgeText}>⚠ Lap Seat — Adult (18+) required</Text>
                                        </View>
                                    </View>
                                }
                            />
                        );
                    }
                    return entries;
                })}

                {/* ── Lap seat policy notice (Seat mode) ─────────────────────── */}
                {!isTicketOnly && hasLapTickets && (
                    <View style={S.lapPolicy}>
                        <Text style={S.lapPolicyTitle}>⚠  Lap Seat Policy</Text>
                        <Text style={S.lapPolicyBody}>
                            Each lap ticket holder must be accompanied by one adult (18 years or older) who holds their own valid ticket. One adult may accommodate only one lap child per seat.
                        </Text>
                        <Text style={S.lapPolicyWarning}>
                            Entry may be denied if a 1:1 adult-to-lap-child ratio cannot be verified at the door. The ticket holder accepts full responsibility for compliance with this policy.
                        </Text>
                    </View>
                )}

                {/* ── Pricing summary ──────────────────────────────────────────── */}
                {subtotal !== undefined && subtotal > 0 && (
                    <View style={S.priceBox} wrap={false}>
                        <View style={S.priceBoxHeader}>
                            <Text style={S.priceBoxHeaderText}>Payment Summary</Text>
                        </View>
                        <View style={S.priceRow}>
                            <Text style={S.priceRowLabel}>Subtotal</Text>
                            <Text style={S.priceRowValue}>${subtotal.toFixed(2)}</Text>
                        </View>
                        {platformFee > 0 && (
                            <View style={S.priceRow}>
                                <Text style={S.priceRowLabel}>Platform Fee</Text>
                                <Text style={S.priceRowValue}>${platformFee.toFixed(2)}</Text>
                            </View>
                        )}
                        {taxAmount > 0 && (
                            <View style={S.priceRow}>
                                <Text style={S.priceRowLabel}>Tax{taxRatePercent > 0 ? ` (${taxRatePercent}%)` : ''}</Text>
                                <Text style={S.priceRowValue}>${taxAmount.toFixed(2)}</Text>
                            </View>
                        )}
                        {platformFee === 0 && taxAmount === 0 && (
                            <Text style={S.priceIncludedText}>Fees & taxes included in ticket price</Text>
                        )}
                        <View style={S.priceDivider} />
                        <View style={S.priceTotalRow}>
                            <Text style={S.priceTotalLabel}>Total Paid</Text>
                            <Text style={S.priceTotalValue}>${(subtotal + platformFee + taxAmount).toFixed(2)}</Text>
                        </View>
                    </View>
                )}
            </Page>
        </Document>
    );

};
