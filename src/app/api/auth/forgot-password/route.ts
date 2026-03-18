import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { mailer } from '@/lib/mailer';
import crypto from 'crypto';

export async function POST(req: Request) {
    try {
        const { email } = await req.json();

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            // Return success even if user doesn't exist to prevent email enumeration
            return NextResponse.json({ message: 'If an account exists with that email, a password reset link has been sent.' });
        }

        // Generate a 32-character hex token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

        await prisma.user.update({
            where: { email },
            data: {
                resetToken,
                resetTokenExpiry
            }
        });

        await mailer.sendPasswordReset(email, resetToken);

        return NextResponse.json({ message: 'If an account exists with that email, a password reset link has been sent.' });
    } catch (error) {
        console.error('Forgot password error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
