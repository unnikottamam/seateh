import { Document, Page, Text, View, StyleSheet, Image, Font } from '@react-pdf/renderer';
import React from 'react';

// Register Inter font for a modern look
Font.register({
    family: 'Inter',
    fonts: [
        { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf', fontWeight: 400 },
        { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf', fontWeight: 600 },
        { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYMZhrib2Bg-4.ttf', fontWeight: 700 },
    ]
});

const styles = StyleSheet.create({
    page: {
        backgroundColor: '#f3f4f6',
        padding: 40,
        fontFamily: 'Inter'
    },
    headerRow: {
        marginBottom: 30
    },
    mainTitle: {
        fontSize: 28,
        fontWeight: 700,
        color: '#111827'
    },
    subTitle: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4
    },
    ticket: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 20,
        minHeight: 220,
        border: '1pt solid #e5e7eb'
    },
    leftCol: {
        width: '70%',
        padding: 24,
        borderRight: '2pt dashed #e5e7eb',
        position: 'relative'
    },
    rightCol: {
        width: '30%',
        backgroundColor: '#fafafa',
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center'
    },
    header: {
        fontSize: 10,
        color: '#6b7280',
        textTransform: 'uppercase',
        marginBottom: 4,
        fontWeight: 600,
        letterSpacing: 1
    },
    title: {
        fontSize: 24,
        fontWeight: 700,
        color: '#111827',
        marginBottom: 12
    },
    infoRow: {
        flexDirection: 'row',
        marginTop: 16
    },
    infoCol: {
        flex: 1
    },
    label: {
        fontSize: 9,
        color: '#9ca3af',
        textTransform: 'uppercase',
        marginBottom: 4
    },
    value: {
        fontSize: 12,
        color: '#374151',
        fontWeight: 600
    },
    cutoutTop: {
        position: 'absolute',
        right: -12,
        top: -12,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f3f4f6',
        border: '1pt solid #e5e7eb'
    },
    cutoutBottom: {
        position: 'absolute',
        right: -12,
        bottom: -12,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f3f4f6',
        border: '1pt solid #e5e7eb'
    },
    qrCode: {
        width: 100,
        height: 100,
        marginBottom: 12
    },
    seatText: {
        fontSize: 18,
        fontWeight: 700,
        color: '#10b981',
        textAlign: 'center'
    },
    seatSubtext: {
        fontSize: 10,
        color: '#6b7280',
        marginTop: 4,
        textTransform: 'uppercase'
    }
});

export interface TicketPDFProps {
    order: any;
    eventName: string;
    locationName?: string;
    eventDate: any;
    eventEndDate?: any;
    timezone?: string;
}

export const TicketPDF: React.FC<TicketPDFProps> = ({ order, eventName, locationName, eventDate, eventEndDate, timezone }) => {
    const tz = timezone || 'America/Vancouver';
    const s = eventDate ? new Date(eventDate) : null;
    const e = eventEndDate ? new Date(eventEndDate) : null;
    
    let dateDisplay = 'TBA';
    if (s) {
        try {
            const dateOptions: any = { month: 'short', day: 'numeric', year: 'numeric', timeZone: tz };
            const timeOptions: any = { hour: '2-digit', minute: '2-digit', timeZone: tz };
            
            const dateStr = new Intl.DateTimeFormat('en-US', dateOptions).format(s);
            const startTimeStr = new Intl.DateTimeFormat('en-US', timeOptions).format(s);
            
            if (e && s.toDateString() === e.toDateString()) {
                const endTimeStr = new Intl.DateTimeFormat('en-US', timeOptions).format(e);
                dateDisplay = `${dateStr}, ${startTimeStr} - ${endTimeStr}`;
            } else if (e) {
                const endDateStr = new Intl.DateTimeFormat('en-US', dateOptions).format(e);
                const endTimeStr = new Intl.DateTimeFormat('en-US', timeOptions).format(e);
                dateDisplay = `${dateStr} ${startTimeStr} - ${endDateStr} ${endTimeStr}`;
            } else {
                dateDisplay = `${dateStr}, ${startTimeStr}`;
            }
            // Add timezone short name
            dateDisplay += ` (${tz.split('/').pop()?.replace('_', ' ')})`;
        } catch (err) {
            dateDisplay = s.toLocaleString();
        }
    }

    return (
    <Document>
        <Page size="A4" style={styles.page}>
            <View style={styles.headerRow}>
                <Text style={styles.mainTitle}>Your Tickets</Text>
                <Text style={styles.subTitle}>Order #{order.id}</Text>
                <Text style={styles.subTitle}>Prepared for {order.name || 'Manual Reservation'}{order.email ? ` (${order.email})` : ''}</Text>
            </View>

            {order.seats.map((seat: any) => {
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${order.id}-${seat.id}`;
                return (
                    <View style={styles.ticket} key={seat.id} wrap={false}>
                        <View style={styles.leftCol}>
                            <View style={styles.cutoutTop as any} />
                            <View style={styles.cutoutBottom as any} />

                            <Text style={styles.header}>Admit One</Text>
                            <Text style={styles.title}>{eventName}</Text>

                            <View style={styles.infoRow}>
                                <View style={styles.infoCol}>
                                    <Text style={styles.label}>Date & Time</Text>
                                    <Text style={styles.value}>{dateDisplay}</Text>
                                </View>
                                <View style={styles.infoCol}>
                                    <Text style={styles.label}>Location</Text>
                                    <Text style={styles.value}>{locationName || 'Main Venue'}</Text>
                                </View>
                            </View>

                            <View style={styles.infoRow}>
                                <View style={styles.infoCol}>
                                    <Text style={styles.label}>Ticket Type</Text>
                                    <Text style={styles.value}>{seat.type} / {seat.level}</Text>
                                </View>
                                <View style={styles.infoCol}>
                                    <Text style={styles.label}>Order ID</Text>
                                    <Text style={styles.value}>{order.id.split('-')[0]}</Text>
                                </View>
                            </View>
                        </View>

                        <View style={styles.rightCol}>
                            <Image style={styles.qrCode} src={qrUrl} />
                            <Text style={styles.seatText}>Row {seat.rowLabel || seat.row}</Text>
                            <Text style={styles.seatText}>Seat {seat.colLabel || seat.col}</Text>
                            <Text style={styles.seatSubtext}>${seat.price} PAID</Text>
                        </View>
                    </View>
                );
            })}
        </Page>
    </Document>
        );
};
