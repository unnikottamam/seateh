import { Resend } from 'resend';
import { render } from '@react-email/render';
import OrderConfirmationEmail from '@/emails/OrderConfirmation';
import OTPLoginEmail from '@/emails/OTPLogin';
import VerifyEmail from '@/emails/VerifyEmail';
import RegistrationSuccessEmail from '@/emails/RegistrationSuccess';
import PasswordResetEmail from '@/emails/PasswordReset';
import EventPendingReviewEmail from '@/emails/EventPendingReview';
import EventPublishedEmail from '@/emails/EventPublished';
import * as React from 'react';

const resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

const FROM_EMAIL = process.env.EMAIL_FROM || 'Ticket System <onboarding@resend.dev>';

export const mailer = {
    async sendOTP(email: string, code: string) {
        if (!resend) {
            console.log(`[MOCK EMAIL] OTP for ${email}: ${code}`);
            return;
        }
        try {
            const html = await render(React.createElement(OTPLoginEmail, { code }));
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Your login verification code',
                html: html,
            });
        } catch (error) {
            console.error('Failed to send OTP email:', error);
        }
    },

    async sendVerification(email: string, name: string, url: string) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Verification for ${email}: ${url}`);
            return;
        }
        try {
            const html = await render(React.createElement(VerifyEmail, { name, url }));
            const result = await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Verify your email address',
                html: html,
            });
            if (result.error) {
                console.error('[mailer] Resend error sending verification email:', JSON.stringify(result.error));
            } else {
                console.log(`[mailer] Verification email sent to ${email}, id: ${result.data?.id}`);
            }
        } catch (error) {
            console.error('[mailer] Exception sending verification email:', error);
        }
    },

    async sendWelcome(email: string, name: string) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Welcome email to ${email}`);
            return;
        }
        try {
            const html = await render(React.createElement(RegistrationSuccessEmail, { name }));
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Registration Successful',
                html: html,
            });
        } catch (error) {
            console.error('Failed to send welcome email:', error);
        }
    },

    async sendOrderConfirmation(email: string, orderData: any) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Order confirmation for ${orderData.orderId} to ${email}`);
            return;
        }
        try {
            const html = await render(React.createElement(OrderConfirmationEmail, orderData));
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Your Ticket Confirmation',
                html: html,
            });
        } catch (error) {
            console.error('Failed to send order confirmation email:', error);
        }
    },

    async sendEventPendingReview(emails: string[], data: { eventName: string; organizationName: string; eventDate?: string; adminUrl: string }) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Event pending review: ${data.eventName} — notifying ${emails.length} admin(s)`);
            return;
        }
        try {
            const html = await render(React.createElement(EventPendingReviewEmail, data));
            await Promise.all(emails.map(email =>
                resend!.emails.send({
                    from: FROM_EMAIL,
                    to: email,
                    subject: 'New Event Awaiting Review',
                    html,
                })
            ));
        } catch (error) {
            console.error('Failed to send event pending review email:', error);
        }
    },

    async sendEventPublished(email: string, data: { eventName: string; organizationName: string; eventDate?: string; venueName?: string; eventUrl: string; manageUrl: string }) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Event published: ${data.eventName} — notifying org at ${email}`);
            return;
        }
        try {
            const html = await render(React.createElement(EventPublishedEmail, data));
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: `Your event "${data.eventName}" is now live!`,
                html,
            });
        } catch (error) {
            console.error('Failed to send event published email:', error);
        }
    },

    async sendPasswordReset(email: string, url: string) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Password Reset for ${email}: ${url}`);
            return;
        }
        try {
            const html = await render(React.createElement(PasswordResetEmail, { url }));
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Reset your password',
                html: html,
            });
        } catch (error) {
            console.error('Failed to send password reset email:', error);
        }
    },

    async sendReservationOTP(email: string, code: string, eventName: string, seatCount: number) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Free reservation OTP for ${email}: ${code} (event: ${eventName})`)
            return
        }
        try {
            const ReservationOTPEmail = require('@/emails/ReservationOTP').default
            const html = await render(React.createElement(ReservationOTPEmail, { code, eventName, seatCount }))
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: `Confirm your reservation for ${eventName}`,
                html,
            })
        } catch (error) {
            console.error('Failed to send reservation OTP email:', error)
        }
    },
};
