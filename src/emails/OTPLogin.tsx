import * as React from 'react';

export interface OTPLoginProps {
    code: string;
}

const OTPLoginEmail: React.FC<OTPLoginProps> = ({ code }) => (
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
            <div style={{ color: '#10b981', fontSize: '14px', fontWeight: '900', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>
                Authentication Required
            </div>

            <h1 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                Your Login Code
            </h1>

            <p style={{ color: '#9ca3af', lineHeight: '1.6', fontSize: '15px' }}>
                Enter the following code to complete your sign-in. This code will expire in 10 minutes.
            </p>

            <div style={{
                backgroundColor: '#0a0a0a',
                borderRadius: '16px',
                padding: '24px',
                margin: '32px 0',
                fontSize: '48px',
                fontWeight: '900',
                letterSpacing: '8px',
                color: '#10b981',
                border: '1px solid #262626'
            }}>
                {code}
            </div>

            <p style={{ color: '#525252', fontSize: '12px', marginTop: '32px' }}>
                If you didn't request this code, you can safely ignore this email.
            </p>
        </div>

        <div style={{ textAlign: 'center', marginTop: '32px', color: '#525252', fontSize: '12px' }}>
            © {new Date().getFullYear()} SeatEh. All rights reserved.
        </div>
    </div>
);

export default OTPLoginEmail;
