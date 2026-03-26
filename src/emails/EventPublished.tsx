import * as React from 'react';

export interface EventPublishedProps {
    eventName: string;
    organizationName: string;
    eventDate?: string;
    venueName?: string;
    eventUrl: string;
    manageUrl: string;
}

const EventPublishedEmail: React.FC<EventPublishedProps> = ({
    eventName,
    organizationName,
    eventDate,
    venueName,
    eventUrl,
    manageUrl,
}) => (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 600, margin: '0 auto', backgroundColor: '#0a0a0a', color: '#ffffff', padding: 32, borderRadius: 12 }}>
        <div style={{ marginBottom: 32 }}>
            <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px' }}>
                Seat<span style={{ color: '#10b981' }}>Eh</span>
            </span>
        </div>

        <div style={{ backgroundColor: '#10b98110', border: '1px solid #10b98130', borderRadius: 10, padding: '12px 16px', marginBottom: 24 }}>
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#34d399' }}>
                Your Event Is Now Live
            </span>
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, color: '#ffffff' }}>
            🎉 Event Published!
        </h1>
        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
            Great news, <strong style={{ color: '#d1d5db' }}>{organizationName}</strong>! Your event has been reviewed and approved by our team. It is now visible to the public and ready to accept ticket reservations.
        </p>

        <div style={{ backgroundColor: '#171717', border: '1px solid #262626', borderRadius: 10, padding: 20, marginBottom: 28 }}>
            <div style={{ marginBottom: 14 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event</span>
                <p style={{ margin: '4px 0 0', fontSize: 17, fontWeight: 700, color: '#ffffff' }}>{eventName}</p>
            </div>
            {eventDate && (
                <div style={{ marginBottom: 14 }}>
                    <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Date</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{eventDate}</p>
                </div>
            )}
            {venueName && (
                <div>
                    <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Venue</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#d1d5db' }}>{venueName}</p>
                </div>
            )}
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
            <a
                href={eventUrl}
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
                    marginRight: 12,
                    marginBottom: 8,
                }}
            >
                View Public Event →
            </a>
            <a
                href={manageUrl}
                style={{
                    display: 'inline-block',
                    backgroundColor: '#1f2937',
                    color: '#d1d5db',
                    padding: '14px 28px',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: 'none',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: 8,
                }}
            >
                Manage Event
            </a>
        </div>

        <p style={{ color: '#4b5563', fontSize: 12, marginTop: 8, borderTop: '1px solid #1f2937', paddingTop: 20 }}>
            This notification was sent to the organizer of this event. If you have questions, please contact the SeatEh support team.
        </p>
    </div>
);

export default EventPublishedEmail;
