import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { mailer } from '@/lib/mailer';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
        return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/login?error=MissingToken`);
    }

    // Find user by verification token
    const { data: user } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('verification_token', token)
        .single();

    if (!user) {
        return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/login?error=InvalidToken`);
    }

    // Update user
    await supabaseAdmin
        .from('users')
        .update({
            email_verified: new Date().toISOString(),
            verification_token: null
        })
        .eq('id', user.id);

    // Send Welcome Email
    await mailer.sendWelcome(user.email, user.name);

    return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/login?verified=true`);
}
