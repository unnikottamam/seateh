import * as React from 'react';

export interface PasswordResetProps {
    token: string;
}

const PasswordReset: React.FC<PasswordResetProps> = ({ token }) => {
    const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${token}`;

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
                <div style={{ color: '#3b82f6', fontSize: '14px', fontWeight: '900', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>
                    Password Recovery
                </div>

                <h1 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                    Reset Your Password
                </h1>

                <p style={{ color: '#9ca3af', lineHeight: '1.6', fontSize: '15px', marginBottom: '32px' }}>
                    We received a request to reset your password. If you didn't make this request, you can safely ignore this email.
                </p>

                <a
                    href={resetUrl}
                    style={{
                        display: 'block',
                        backgroundColor: '#3b82f6',
                        color: '#ffffff',
                        textAlign: 'center',
                        padding: '16px 32px',
                        borderRadius: '16px',
                        fontSize: '14px',
                        fontWeight: '900',
                        textDecoration: 'none',
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        boxShadow: '0 10px 20px -5px rgba(59, 130, 246, 0.4)'
                    }}
                >
                    Reset Password
                </a>

                <p style={{ color: '#525252', fontSize: '12px', marginTop: '32px', lineHeight: '1.6' }}>
                    Or copy and paste this link into your browser:<br />
                    <a href={resetUrl} style={{ color: '#3b82f6', textDecoration: 'none' }}>{resetUrl}</a>
                </p>

                <p style={{ color: '#525252', fontSize: '11px', marginTop: '16px' }}>
                    This link will expire in 1 hour.
                </p>
            </div>

            <div style={{ textAlign: 'center', marginTop: '32px', color: '#525252', fontSize: '12px' }}>
                © 2026 Ticket Seating System. All rights reserved.
            </div>
        </div>
    );
};

export default PasswordReset;
