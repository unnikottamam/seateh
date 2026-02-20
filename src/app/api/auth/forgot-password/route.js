import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function POST(request) {
    try {
        const { email } = await request.json();

        const { data: user } = await supabaseAdmin
            .from('users')
            .select('id, email')
            .eq('email', email)
            .single();

        if (!user) {
            // Return success even if user doesn't exist to prevent enumeration
            return NextResponse.json({ success: true });
        }

        const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const expiry = new Date(Date.now() + 3600000).toISOString(); // 1 hour

        await supabaseAdmin
            .from('users')
            .update({
                reset_token: resetToken,
                reset_token_expiry: expiry
            })
            .eq('id', user.id);

        if (resend) {
            const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${resetToken}`;
            await resend.emails.send({
                from: 'Ticket System <onboarding@resend.dev>',
                to: email,
                subject: 'Reset your password',
                html: `<p>You requested a password reset.</p><p>Click the link below to set a new password (expires in 1 hour):</p><a href="${resetUrl}">${resetUrl}</a>`
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
