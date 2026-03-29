import { Resend } from 'resend';
import { render } from '@react-email/render';
import OrderConfirmationEmail from '@/emails/OrderConfirmation';
import OTPLoginEmail from '@/emails/OTPLogin';
import VerifyEmail from '@/emails/VerifyEmail';
import RegistrationSuccessEmail from '@/emails/RegistrationSuccess';
import PasswordResetEmail from '@/emails/PasswordReset';
import EventPendingReviewEmail from '@/emails/EventPendingReview';
import EventPublishedEmail from '@/emails/EventPublished';
import EventCancelledEmail from '@/emails/EventCancelled';
import EventCancellationRequestedEmail from '@/emails/EventCancellationRequested';
import EventTimeChangedEmail from '@/emails/EventTimeChanged';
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

    async sendEventCancellationRequest(
        emails: string[],
        data: {
            eventName: string;
            organizationName: string;
            eventDate?: string;
            venueName?: string;
            cancellationReason: string;
            adminUrl: string;
        }
    ) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Cancellation request for "${data.eventName}" — notifying ${emails.length} super admin(s)`);
            return;
        }
        try {
            const html = await render(React.createElement(EventCancellationRequestedEmail, data));
            await Promise.all(emails.map(email =>
                resend!.emails.send({
                    from: FROM_EMAIL,
                    to: email,
                    subject: `[Action Required] Cancellation Request: ${data.eventName}`,
                    html,
                })
            ));
        } catch (error) {
            console.error('Failed to send event cancellation request email:', error);
        }
    },

    async sendEventCancellationBulk(
        recipients: { email: string; name?: string }[],
        data: {
            eventId: string;
            eventName: string;
            eventDate?: string;
            venueName?: string;
            cancellationReason: string;
            contactEmail: string;
            contactPhone?: string;
        }
    ) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Event cancellation for "${data.eventName}" — ${recipients.length} recipient(s)`);
            return;
        }
        if (!recipients.length) return;

        const subject = `Event Cancelled: ${data.eventName}`;
        // Unique reference ID prevents Gmail/Outlook threading duplicates into one thread
        const entityRefId = `event-cancel-${data.eventId}-${Date.now()}`;

        // Build all email payloads (personalized per recipient)
        const buildPayload = async (r: { email: string; name?: string }) => {
            const html = await render(
                React.createElement(EventCancelledEmail, { ...data, recipientName: r.name })
            );
            return {
                from: FROM_EMAIL,
                to: r.email,
                subject,
                html,
                // Bulk-email best-practice headers
                headers: {
                    // Allows one-click unsubscribe in supporting mail clients
                    'List-Unsubscribe': `<mailto:${data.contactEmail}?subject=Unsubscribe%20from%20${encodeURIComponent(data.eventName)}>`,
                    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                    // Signals bulk/transactional mail — lowers spam score
                    'Precedence': 'bulk',
                    // Unique per-batch ID: prevents spam filters de-duping identical bulk messages
                    'X-Entity-Ref-ID': entityRefId,
                },
                replyTo: data.contactEmail,
            };
        };

        try {
            // Pre-render all payloads
            const allPayloads = await Promise.all(recipients.map(buildPayload));

            // Resend batch.send accepts up to 100 per call; chunk + stagger for large lists
            const CHUNK = 50;
            for (let i = 0; i < allPayloads.length; i += CHUNK) {
                const chunk = allPayloads.slice(i, i + CHUNK);
                await resend.batch.send(chunk as any);
                // 1 s pause between chunks — avoids hitting rate limits and looks less spammy
                if (i + CHUNK < allPayloads.length) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
        } catch (error) {
            console.error('Failed to send event cancellation emails:', error);
        }
    },

    async sendEventTimeChangedBulk(
        data: {
            eventId: string;
            eventName: string;
            oldStart: string;
            oldEnd: string;
            newStart: string;
            newEnd: string;
            timezone: string;
        }
    ) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Event time change for "${data.eventName}" — notifying all customers`);
            return;
        }

        // 1. Fetch all confirmed/paid orders for this event to get recipient list
        const prisma = (await import('@/lib/prisma')).default;
        const event = await prisma.event.findUnique({
            where: { id: data.eventId },
            select: { 
                organization: { select: { email: true } },
                cancellationContactEmail: true 
            }
        });

        const contactEmail = event?.cancellationContactEmail || event?.organization?.email || FROM_EMAIL;

        const orders = await prisma.order.findMany({
            where: { 
                eventId: data.eventId,
                status: { in: ['CONFIRMED', 'PAID', 'MANUAL_RESERVED'] }
            },
            select: { email: true, firstName: true }
        });

        if (!orders.length) return;

        // Deduplicate by email
        const recipients = Array.from(new Map(orders.map(o => [o.email?.toLowerCase(), { email: o.email!, name: o.firstName }])).values())
            .filter(r => !!r.email);

        const subject = `Schedule Updated: ${data.eventName}`;
        const entityRefId = `event-time-${data.eventId}-${Date.now()}`;

        const buildPayload = async (r: { email: string; name?: string }) => {
            const html = await render(
                React.createElement(EventTimeChangedEmail, { ...data, recipientName: r.name, contactEmail })
            );
            return {
                from: FROM_EMAIL,
                to: r.email,
                subject,
                html,
                headers: {
                    'List-Unsubscribe': `<mailto:${contactEmail}?subject=Unsubscribe%20from%20${encodeURIComponent(data.eventName)}>`,
                    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                    'Precedence': 'bulk',
                    'X-Entity-Ref-ID': entityRefId,
                },
                replyTo: contactEmail,
            };
        };

        try {
            const allPayloads = await Promise.all(recipients.map(buildPayload));
            const CHUNK = 50;
            for (let i = 0; i < allPayloads.length; i += CHUNK) {
                const chunk = allPayloads.slice(i, i + CHUNK);
                await resend.batch.send(chunk as any);
                if (i + CHUNK < allPayloads.length) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
        } catch (error) {
            console.error('Failed to send event time change emails:', error);
        }
    },
};
