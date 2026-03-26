import * as React from 'react';

export interface EventPendingReviewProps {
    eventName: string;
    organizationName: string;
    eventDate?: string;
    adminUrl: string;
}

const EventPendingReviewEmail: React.FC<EventPendingReviewProps> = ({
    eventName,
    organizationName,
    eventDate,
    adminUrl,
}) => (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 600, margin: '0 auto', backgroundColor: '#0a0a0a', color: '#ffffff', padding: 32, borderRadius: 12 }}>
        <div style={{ marginBottom: 32 }}>
            <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px' }}>
                Seat<span style={{ color: '#10b981' }}>Eh</span>
            </span>
        </div>

        <div style={{ backgroundColor: '#f59e0b10', border: '1px solid #f59e0b30', borderRadius: 10, padding: '12px 16px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#fbbf24' }}>
                Action Required — Event Awaiting Review
            </span>
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, color: '#ffffff' }}>
            New Event Submitted for Review
        </h1>
        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
            An organization has submitted an event for review and approval. Please review and publish it when ready.
        </p>

        <div style={{ backgroundColor: '#171717', border: '1px solid #262626', borderRadius: 10, padding: 20, marginBottom: 28 }}>
            <div style={{ marginBottom: 12 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event</span>
                <p style={{ margin: '4px 0 0', fontSize: 16, fontWeight: 700, color: '#ffffff' }}>{eventName}</p>
            </div>
            <div style={{ marginBottom: 12 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Organization</span>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{organizationName}</p>
            </div>
            {eventDate && (
                <div>
                    <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event Date</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{eventDate}</p>
                </div>
            )}
        </div>

        <a
            href={adminUrl}
            style={{
                display: 'inline-block',
                backgroundColor: '#059669',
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
            Review &amp; Approve Event →
        </a>

        <p style={{ color: '#4b5563', fontSize: 12, marginTop: 32, borderTop: '1px solid #1f2937', paddingTop: 20 }}>
            This notification was sent to SeatEh administrators. Do not reply to this email.
        </p>
    </div>
);

export default EventPendingReviewEmail;
