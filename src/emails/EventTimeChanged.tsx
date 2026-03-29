import * as React from 'react';

export interface EventTimeChangedProps {
    recipientName?: string;
    eventName: string;
    oldStart: string;
    oldEnd: string;
    newStart: string;
    newEnd: string;
    timezone: string;
    contactEmail: string;
}

const formatDate = (dateStr: string, tz: string) => {
    try {
        const d = new Date(dateStr);
        return d.toLocaleString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            timeZoneName: 'short',
            timeZone: tz,
        });
    } catch (e) {
        return dateStr;
    }
};

const EventTimeChangedEmail: React.FC<EventTimeChangedProps> = ({
    recipientName,
    eventName,
    oldStart,
    oldEnd,
    newStart,
    newEnd,
    timezone,
    contactEmail,
}) => (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: 600, margin: '0 auto', backgroundColor: '#0a0a0a', color: '#ffffff', padding: 32, borderRadius: 12 }}>
        <div style={{ marginBottom: 32 }}>
            <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.5px' }}>
                Seat<span style={{ color: '#10b981' }}>Eh</span>
            </span>
        </div>

        <div style={{ backgroundColor: '#3b82f610', border: '1px solid #3b82f630', borderRadius: 10, padding: '12px 16px', marginBottom: 24 }}>
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#60a5fa' }}>
                Important — Event Schedule Updated
            </span>
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, color: '#ffffff' }}>
            Schedule Change Notice
        </h1>
        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
            {recipientName ? `Hi ${recipientName}, the` : 'The'} organizer has updated the date or time for the following event. 
            Please review the updated schedule below for your tickets.
        </p>

        <div style={{ backgroundColor: '#171717', border: '1px solid #262626', borderRadius: 10, padding: 20, marginBottom: 24 }}>
            <div style={{ marginBottom: 20 }}>
                <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#6b7280' }}>Event</span>
                <p style={{ margin: '4px 0 0', fontSize: 17, fontWeight: 700, color: '#ffffff' }}>{eventName}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '16px' }}>
                <div style={{ backgroundColor: '#ef444408', border: '1px solid #ef444420', borderRadius: 8, padding: '12px 14px' }}>
                    <span style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#f87171' }}>Old Schedule</span>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#9ca3af', textDecoration: 'line-through' }}>
                        {formatDate(oldStart, timezone)}
                    </p>
                </div>

                <div style={{ backgroundColor: '#10b98108', border: '1px solid #10b98120', borderRadius: 8, padding: '12px 14px' }}>
                    <span style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#34d399' }}>New Schedule</span>
                    <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
                        {formatDate(newStart, timezone)}
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7280' }}>
                        to {formatDate(newEnd, timezone)}
                    </p>
                </div>
            </div>
        </div>

        <div style={{ backgroundColor: '#1c1917', border: '1px solid #262626', borderRadius: 10, padding: 20, marginBottom: 28 }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 900, color: '#ffffff' }}>Questions or Issues?</p>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#d1d5db', lineHeight: 1.6 }}>
                If this schedule change no longer works for you, please contact the event organizer directly to discuss options or potential refunds.
            </p>
            <div style={{ borderTop: '1px solid #262626', paddingTop: 14 }}>
                <p style={{ margin: '0', fontSize: 12, color: '#9ca3af' }}>
                    <strong style={{ color: '#e5e7eb' }}>Organizer Contact:</strong>{' '}
                    <a href={`mailto:${contactEmail}`} style={{ color: '#34d399', textDecoration: 'none' }}>{contactEmail}</a>
                </p>
            </div>
        </div>

        <p style={{ color: '#4b5563', fontSize: 11, marginTop: 8, borderTop: '1px solid #1f2937', paddingTop: 20, lineHeight: 1.6 }}>
            This notification was sent automatically because you have an active booking for this event. 
            SeatEh is a platform provider and is not responsible for event schedule changes or refund policies.
        </p>
    </div>
);

export default EventTimeChangedEmail;
