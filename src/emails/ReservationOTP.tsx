import * as React from 'react'

interface ReservationOTPProps {
    code: string
    eventName: string
    seatCount: number
}

export default function ReservationOTPEmail({ code, eventName, seatCount }: ReservationOTPProps) {
    return (
        <div style={{ fontFamily: 'Arial, sans-serif', backgroundColor: '#0a0a0a', color: '#ffffff', padding: '40px 20px', maxWidth: '480px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                <span style={{ fontSize: '22px', fontWeight: 900, letterSpacing: '-0.5px' }}>
                    Seat<span style={{ color: '#10b981' }}>Eh</span>
                </span>
            </div>

            <div style={{ backgroundColor: '#171717', border: '1px solid #262626', borderRadius: '16px', padding: '32px', textAlign: 'center' }}>
                <div style={{ marginBottom: '8px', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '3px', color: '#10b981' }}>
                    Free Reservation Code
                </div>
                <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff', margin: '0 0 24px' }}>
                    {eventName}
                </h1>

                <div style={{ backgroundColor: '#0a0a0a', border: '1px solid #262626', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
                    <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '12px' }}>
                        Your confirmation code
                    </div>
                    <div style={{ fontSize: '48px', fontWeight: 900, letterSpacing: '12px', color: '#10b981', fontVariantNumeric: 'tabular-nums' }}>
                        {code}
                    </div>
                </div>

                <p style={{ color: '#9ca3af', fontSize: '14px', lineHeight: 1.6, margin: '0 0 8px' }}>
                    Enter this code to confirm your free reservation of <strong style={{ color: '#ffffff' }}>{seatCount} {seatCount === 1 ? 'seat' : 'seats'}</strong>.
                </p>
                <p style={{ color: '#6b7280', fontSize: '12px', margin: '0' }}>
                    This code expires in <strong style={{ color: '#f59e0b' }}>10 minutes</strong>.
                </p>
            </div>

            <p style={{ color: '#4b5563', fontSize: '11px', textAlign: 'center', marginTop: '24px' }}>
                If you did not request this, you can safely ignore this email.
            </p>
        </div>
    )
}
