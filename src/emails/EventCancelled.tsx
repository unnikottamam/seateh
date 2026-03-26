import * as React from 'react';

export interface EventCancelledProps {
    recipientName?: string;
    eventName: string;
    eventDate?: string;
    venueName?: string;
    cancellationReason: string;
    contactEmail: string;
    contactPhone?: string;
}

const EventCancelledEmail: React.FC<EventCancelledProps> = ({
    recipientName,
    eventName,
    eventDate,
    venueName,
    cancellationReason,
    contactEmail,
    contactPhone,
}) => (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 600, margin: '0 auto', backgroundColor: '#0a0a0a', color: '#ffffff', padding: 32, borderRadius: 12 }}>
        <div style={{ marginBottom: 32 }}>
            <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px' }}>
                Seat<span style={{ color: '#10b981' }}>Eh</span>
            </span>
        </div>

        <div style={{ backgroundColor: '#ef444410', border: '1px solid #ef444430', borderRadius: 10, padding: '12px 16px', marginBottom: 24 }}>
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#f87171' }}>
                Important — Event Cancelled
            </span>
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, color: '#ffffff' }}>
            Event Cancellation Notice
        </h1>
        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
            {recipientName ? `Hi ${recipientName}, we` : 'We'} regret to inform you that the following event has been cancelled.
            {' '}Please read the details below regarding your booking.
        </p>

        <div style={{ backgroundColor: '#171717', border: '1px solid #262626', borderRadius: 10, padding: 20, marginBottom: 24 }}>
            <div style={{ marginBottom: 14 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event</span>
                <p style={{ margin: '4px 0 0', fontSize: 17, fontWeight: 700, color: '#ffffff' }}>{eventName}</p>
            </div>
            {eventDate && (
                <div style={{ marginBottom: 14 }}>
                    <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Originally Scheduled</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{eventDate}</p>
                </div>
            )}
            {venueName && (
                <div style={{ marginBottom: 14 }}>
                    <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Venue</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{venueName}</p>
                </div>
            )}
            <div>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Reason for Cancellation</span>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: '#fca5a5', lineHeight: 1.6 }}>{cancellationReason}</p>
            </div>
        </div>

        <div style={{ backgroundColor: '#1c1917', border: '1px solid #f59e0b30', borderRadius: 10, padding: 20, marginBottom: 28 }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 900, color: '#fbbf24' }}>Refund Information</p>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#d1d5db', lineHeight: 1.6 }}>
                Refunds are handled directly by the event organizer. SeatEh is a ticketing platform and is not involved in payment processing or refund decisions.
                Please contact the organizer directly using the details below.
            </p>
            <div style={{ borderTop: '1px solid #292524', paddingTop: 14 }}>
                <p style={{ margin: '0 0 6px', fontSize: 12, color: '#9ca3af' }}>
                    <strong style={{ color: '#e5e7eb' }}>Email:</strong>{' '}
                    <a href={`mailto:${contactEmail}`} style={{ color: '#34d399', textDecoration: 'none' }}>{contactEmail}</a>
                </p>
                {contactPhone && (
                    <p style={{ margin: 0, fontSize: 12, color: '#9ca3af' }}>
                        <strong style={{ color: '#e5e7eb' }}>Phone:</strong>{' '}{contactPhone}
                    </p>
                )}
            </div>
        </div>

        <p style={{ color: '#4b5563', fontSize: 12, marginTop: 8, borderTop: '1px solid #1f2937', paddingTop: 20, lineHeight: 1.6 }}>
            This notification was sent because you have a booking for the above event.
            SeatEh acts solely as a platform connecting organizers and attendees and bears no responsibility for refunds or event cancellations.
            If you believe you received this in error, please contact the organizer at {contactEmail}.
        </p>
    </div>
);

export default EventCancelledEmail;
