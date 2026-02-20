import { Resend } from 'resend';
import OrderConfirmationEmail from '@/emails/OrderConfirmation';
import OTPLoginEmail from '@/emails/OTPLogin';
import VerifyEmail from '@/emails/VerifyEmail';
import RegistrationSuccessEmail from '@/emails/RegistrationSuccess';

const resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

const FROM_EMAIL = 'Ticket System <onboarding@resend.dev>';

export const mailer = {
    async sendOTP(email, code) {
        if (!resend) {
            console.log(`[MOCK EMAIL] OTP for ${email}: ${code}`);
            return;
        }
        try {
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: `${code} is your login code`,
                react: OTPLoginEmail({ code }),
            });
        } catch (error) {
            console.error('Failed to send OTP email:', error);
        }
    },

    async sendVerification(email, name, token) {
        if (!resend) {
            const url = `${process.env.NEXTAUTH_URL}/api/auth/verify?token=${token}`;
            console.log(`[MOCK EMAIL] Verification for ${email}: ${url}`);
            return;
        }
        try {
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Verify your email address',
                react: VerifyEmail({ name, token }),
            });
        } catch (error) {
            console.error('Failed to send verification email:', error);
        }
    },

    async sendWelcome(email, name) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Welcome email to ${email}`);
            return;
        }
        try {
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Registration Successful',
                react: RegistrationSuccessEmail({ name }),
            });
        } catch (error) {
            console.error('Failed to send welcome email:', error);
        }
    },

    async sendOrderConfirmation(email, orderData) {
        if (!resend) {
            console.log(`[MOCK EMAIL] Order confirmation for ${orderData.orderId} to ${email}`);
            return;
        }
        try {
            await resend.emails.send({
                from: FROM_EMAIL,
                to: email,
                subject: 'Your Ticket Confirmation',
                react: OrderConfirmationEmail(orderData),
            });
        } catch (error) {
            console.error('Failed to send order confirmation email:', error);
        }
    }
};
