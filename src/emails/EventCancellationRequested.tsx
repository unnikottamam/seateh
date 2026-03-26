import * as React from 'react';

export interface EventCancellationRequestedProps {
    eventName: string;
    organizationName: string;
    eventDate?: string;
    venueName?: string;
    cancellationReason: string;
    adminUrl: string;
}

const EventCancellationRequestedEmail: React.FC<EventCancellationRequestedProps> = ({
    eventName,
    organizationName,
    eventDate,
    venueName,
    cancellationReason,
    adminUrl,
}) => (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 600, margin: '0 auto', backgroundColor: '#0a0a0a', color: '#ffffff', padding: 32, borderRadius: 12 }}>
        <div style={{ marginBottom: 32 }}>
            <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px' }}>
                Seat<span style={{ color: '#10b981' }}>Eh</span>
            </span>
        </div>

        <div style={{ backgroundColor: '#f97316' + '15', border: '1px solid #f97316' + '40', borderRadius: 10, padding: '12px 16px', marginBottom: 24 }}>
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#fb923c' }}>
                Action Required — Cancellation Request
            </span>
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, color: '#ffffff' }}>
            Event Cancellation Requested
        </h1>
        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
            An organizer has requested cancellation of a published event. Please review the request and take action.
            The event has been locked pending your decision.
        </p>

        <div style={{ backgroundColor: '#171717', border: '1px solid #262626', borderRadius: 10, padding: 20, marginBottom: 28 }}>
            <div style={{ marginBottom: 14 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event</span>
                <p style={{ margin: '4px 0 0', fontSize: 17, fontWeight: 700, color: '#ffffff' }}>{eventName}</p>
            </div>
            <div style={{ marginBottom: 14 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Organization</span>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{organizationName}</p>
            </div>
            {eventDate && (
                <div style={{ marginBottom: 14 }}>
                    <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event Date</span>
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
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Reason Provided</span>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: '#fca5a5', lineHeight: 1.6 }}>{cancellationReason}</p>
            </div>
        </div>

        <a
            href={adminUrl}
            style={{
                display: 'inline-block',
                backgroundColor: '#dc2626',
                color: '#ffffff',
                padding: '14px 28px',
                borderRadius: 10,
                fontWeight: 900,
                fontSize: 13,
                textDecoration: 'none',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
            }}
        >
            Review &amp; Act on Request →
        </a>

        <p style={{ color: '#4b5563', fontSize: 12, marginTop: 32, borderTop: '1px solid #1f2937', paddingTop: 20 }}>
            This notification was sent to SeatEh super administrators only. The event is currently locked and no further changes can be made by the organizer until this request is resolved.
        </p>
    </div>
);

export default EventCancellationRequestedEmail;
