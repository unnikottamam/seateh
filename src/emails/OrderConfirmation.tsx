import * as React from 'react';

export interface OrderConfirmationProps {
    orderId: string;
    firstName: string;
    lastName: string;
    total: number;
    seats: {
        id: string;
        eventId: string;
        row: number;
        col: number;
        rowLabel?: string;
        colLabel?: string;
        level?: string;
        type: string;
        price: number;
    }[];
    ticketSelections?: {
        name: string;
        categoryLabel?: string;
        subType?: string;
        price: number;
        quantity: number;
        requiresSeat?: boolean;
    }[];
    eventName: string;
    eventDate: Date | string | null;
    eventEndDate?: Date | string | null;
    timezone?: string;
    locationName?: string;
}

const OrderConfirmationEmail: React.FC<OrderConfirmationProps> = ({ orderId, firstName, lastName, total, seats, ticketSelections, eventName, eventDate, eventEndDate, timezone, locationName }) => {
    const isTicketOnly = (!seats || seats.length === 0) && ticketSelections && ticketSelections.length > 0
    const totalQty = isTicketOnly
        ? ticketSelections!.reduce((sum, t) => sum + t.quantity, 0)
        : seats?.length || 0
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
            dateDisplay += ` (${tz.split('/').pop()?.replace('_', ' ')})`;
        } catch (err) {
            dateDisplay = s.toLocaleString();
        }
    }

    return (
    <div style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        backgroundColor: '#0a0a0a',
        padding: '40px 20px',
        color: '#ffffff'
    }}>
        <div style={{
            maxWidth: '600px',
            margin: '0 auto',
            backgroundColor: '#171717',
            borderRadius: '32px',
            overflow: 'hidden',
            border: '1px solid #262626',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
        }}>
            {/* Header Section */}
            <div style={{ backgroundColor: '#10b981', padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '12px', fontWeight: '900', letterSpacing: '0.3em', textTransform: 'uppercase', color: 'rgba(0,0,0,0.4)', marginBottom: '12px' }}>
                    {total === 0 ? 'Booking Confirmed' : 'Purchase Confirmed'}
                </div>
                <h1 style={{ fontSize: '32px', fontWeight: '900', margin: 0, color: '#000000', letterSpacing: '-0.04em' }}>
                    Enjoy the Show!
                </h1>
                <div style={{ marginTop: '20px', color: '#000000' }}>
                    <div style={{ fontSize: '20px', fontWeight: '800' }}>{eventName}</div>
                    <div style={{ fontSize: '14px', fontWeight: '600', opacity: 0.8 }}>{dateDisplay}</div>
                    {locationName && <div style={{ fontSize: '14px', fontWeight: '600', opacity: 0.8 }}>{locationName}</div>}
                </div>
            </div>

            {/* Content Section */}
            <div style={{ padding: '40px' }}>
                <p style={{ color: '#9ca3af', fontSize: '16px', lineHeight: '1.6', margin: '0 0 32px 0' }}>
                    Hello {firstName} {lastName}, your order <strong>#{orderId}</strong> has been processed successfully. Your digital tickets are ready below.
                </p>

                {/* Ticket Aesthetic Breakdown */}
                <div style={{ border: '1px dashed #404040', borderRadius: '16px', padding: '24px', backgroundColor: '#0a0a0a' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', borderBottom: '1px solid #262626', paddingBottom: '16px' } as React.CSSProperties}>
                        <div>
                            <div style={{ fontSize: '10px', fontWeight: '900', color: '#525252', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Items</div>
                            <div style={{ fontSize: '18px', fontWeight: '900' }}>{totalQty} Ticket{totalQty !== 1 ? 's' : ''}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '10px', fontWeight: '900', color: '#525252', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{total === 0 ? 'Total' : 'Total Paid'}</div>
                            <div style={{ fontSize: '24px', fontWeight: '900', color: '#10b981' }}>{total === 0 ? 'Free' : `$${total}`}</div>
                        </div>
                    </div>

                    <div>
                        {isTicketOnly ? ticketSelections!.map((sel, i) => (
                            <div key={i} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '12px',
                                backgroundColor: '#171717',
                                borderRadius: '12px',
                                marginBottom: '8px'
                            } as React.CSSProperties}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' } as React.CSSProperties}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        backgroundColor: '#262626',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '18px'
                                    } as React.CSSProperties}>
                                        🎟️
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: '700' }}>
                                            {sel.name}{sel.categoryLabel ? ` — ${sel.categoryLabel}` : sel.subType ? ` — ${sel.subType}` : ''}
                                        </div>
                                        <div style={{ fontSize: '10px', color: '#525252', fontWeight: '900', textTransform: 'uppercase' }}>QTY: {sel.quantity}</div>
                                    </div>
                                </div>
                                <div style={{ fontWeight: '900', fontSize: '14px' }}>{sel.price === 0 ? 'Free' : `$${sel.price * sel.quantity}`}</div>
                            </div>
                        )) : seats.map((seat, i) => (
                            <div key={i} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '12px',
                                backgroundColor: '#171717',
                                borderRadius: '12px',
                                marginBottom: '8px'
                            } as React.CSSProperties}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' } as React.CSSProperties}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        backgroundColor: '#262626',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '18px'
                                    } as React.CSSProperties}>
                                        🎟️
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: '700' }}>Seat {seat.rowLabel || seat.row}-{seat.colLabel || seat.col}</div>
                                        <div style={{ fontSize: '10px', color: '#525252', fontWeight: '900', textTransform: 'uppercase' }}>{seat.type} SECTION</div>
                                    </div>
                                </div>
                                <div style={{ fontWeight: '900', fontSize: '14px' }}>${seat.price}</div>
                            </div>
                        ))}

                        {/* List explicit lap seats independently for seat-based mode (as they don't have a physical seat mapping) */}
                        {!isTicketOnly && ticketSelections && ticketSelections.find(s => s.requiresSeat === false) && ticketSelections.filter(s => s.requiresSeat === false).map((sel, i) => (
                            <div key={`lap-${i}`} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '12px',
                                backgroundColor: '#171717',
                                borderRadius: '12px',
                                marginBottom: '8px',
                                border: '1px solid #451a03'
                            } as React.CSSProperties}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' } as React.CSSProperties}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        backgroundColor: '#451a03',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '18px'
                                    } as React.CSSProperties}>
                                        👶
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: '700', color: '#f59e0b' }}>
                                            Lap Seat{sel.categoryLabel ? ` — ${sel.categoryLabel}` : ''}
                                        </div>
                                        <div style={{ fontSize: '10px', color: '#f59e0b', fontWeight: '900', textTransform: 'uppercase' }}>QTY: {sel.quantity}</div>
                                    </div>
                                </div>
                                <div style={{ fontWeight: '900', fontSize: '14px', color: '#f59e0b' }}>{sel.price === 0 ? 'Free' : `$${sel.price * sel.quantity}`}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Lap Seat Policy — shown only when order contains lap tickets */}
                {ticketSelections && ticketSelections.some(s => s.requiresSeat === false) && (
                    <div style={{
                        marginTop: '24px',
                        borderRadius: '12px',
                        border: '1px solid #92400e',
                        backgroundColor: '#1c1007',
                        padding: '20px',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' } as React.CSSProperties}>
                            <span style={{ fontSize: '16px' }}>⚠️</span>
                            <p style={{ margin: 0, fontSize: '11px', fontWeight: '900', color: '#f59e0b', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                                Lap Seat Policy — Important
                            </p>
                        </div>
                        <p style={{ margin: 0, fontSize: '13px', color: '#d97706', lineHeight: '1.6' }}>
                            Your order includes <strong style={{ color: '#fbbf24' }}>lap seat ticket(s)</strong>. Each lap child must be accompanied by <strong style={{ color: '#fbbf24' }}>one adult (18 years or older)</strong> who holds their own valid ticket. One adult may accommodate only <strong style={{ color: '#fbbf24' }}>one lap child per seat</strong>.
                        </p>
                        <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#92400e', lineHeight: '1.6' }}>
                            Entry may be denied if you cannot verify a 1:1 adult-to-lap-child ratio at the door. By using these tickets, you accept full responsibility for compliance with this policy.
                        </p>
                    </div>
                )}

                {/* Footer Action */}
                <div style={{ textAlign: 'center', marginTop: '40px' }}>
                    <p style={{ color: '#525252', fontSize: '12px' }}>
                        Please have this email ready on your device when you arrive at the venue.
                    </p>
                </div>
            </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '32px', color: '#525252', fontSize: '12px' }}>
            © {new Date().getFullYear()} SeatEh. All rights reserved.
        </div>
    </div>
    );
};

export default OrderConfirmationEmail;
