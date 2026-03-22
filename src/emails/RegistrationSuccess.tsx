import * as React from 'react';

export interface RegistrationSuccessProps {
    name: string;
}

const RegistrationSuccessEmail: React.FC<RegistrationSuccessProps> = ({ name }) => (
    <div style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        backgroundColor: '#0a0a0a',
        padding: '40px 20px',
        color: '#ffffff'
    }}>
        <div style={{
            maxWidth: '480px',
            margin: '0 auto',
            backgroundColor: '#171717',
            borderRadius: '24px',
            padding: '40px',
            border: '1px solid #262626',
            textAlign: 'center'
        }}>
            <div style={{
                width: '64px',
                height: '64px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                borderRadius: '50%',
                margin: '0 auto 24px auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            } as any}>
                <span style={{ fontSize: '32px' }}>✨</span>
            </div>

            <div style={{ color: '#10b981', fontSize: '14px', fontWeight: '900', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>
                Account Verified
            </div>

            <h1 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                Welcome Aboard, {name}!
            </h1>

            <p style={{ color: '#9ca3af', lineHeight: '1.6', fontSize: '15px', marginBottom: '32px' }}>
                Your email has been successfully verified. Your account is now fully active and ready to use. Explore our upcoming events and find your perfect seat!
            </p>

            <a
                href={`${process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/`}
                style={{
                    display: 'inline-block',
                    backgroundColor: '#10b981',
                    color: '#000000',
                    textAlign: 'center',
                    padding: '16px 32px',
                    borderRadius: '16px',
                    fontSize: '14px',
                    fontWeight: '900',
                    textDecoration: 'none',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em'
                }}
            >
                Browse Events
            </a>
        </div>

        <div style={{ textAlign: 'center', marginTop: '32px', color: '#525252', fontSize: '12px' }}>
            © {new Date().getFullYear()} SeatEh. All rights reserved.
        </div>
    </div>
);

export default RegistrationSuccessEmail;
