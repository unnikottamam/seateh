import * as React from 'react';

export interface VerifyEmailProps {
    name: string;
    token: string;
}

const VerifyEmail: React.FC<VerifyEmailProps> = ({ name, token }) => {
    const verifyUrl = `${process.env.NEXTAUTH_URL}/api/auth/verify?token=${token}`;

    return (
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
            }}>
                <div style={{ color: '#10b981', fontSize: '14px', fontWeight: '900', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>
                    Welcome to the Venue
                </div>

                <h1 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                    Hello {name},
                </h1>

                <p style={{ color: '#9ca3af', lineHeight: '1.6', fontSize: '15px', marginBottom: '32px' }}>
                    We're excited to have you! Please verify your email address to activate your account and start booking your favorite events.
                </p>

                <a
                    href={verifyUrl}
                    style={{
                        display: 'block',
                        backgroundColor: '#10b981',
                        color: '#000000',
                        textAlign: 'center',
                        padding: '16px 32px',
                        borderRadius: '16px',
                        fontSize: '14px',
                        fontWeight: '900',
                        textDecoration: 'none',
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        boxShadow: '0 10px 20px -5px rgba(16, 185, 129, 0.4)'
                    }}
                >
                    Verify Email Address
                </a>

                <p style={{ color: '#525252', fontSize: '12px', marginTop: '32px', lineHeight: '1.6' }}>
                    Or copy and paste this link into your browser:<br />
                    <a href={verifyUrl} style={{ color: '#10b981', textDecoration: 'none' }}>{verifyUrl}</a>
                </p>
            </div>

            <div style={{ textAlign: 'center', marginTop: '32px', color: '#525252', fontSize: '12px' }}>
                © 2026 Ticket Seating System. All rights reserved.
            </div>
        </div>
    );
};

export default VerifyEmail;
