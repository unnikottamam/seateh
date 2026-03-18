import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(request: Request) {
    try {
        const { email, code } = await request.json();

        if (!email || !code) {
            return NextResponse.json({ error: 'Missing email or code' }, { status: 400 });
        }

        const { data: user } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('email', email)
            .single();

        if (!user || user.two_factor_code !== code || new Date(user.two_factor_expiry) < new Date()) {
            return NextResponse.json({ error: 'Invalid or expired 2FA code' }, { status: 400 });
        }

        // Clear the code after successful verification
        await supabaseAdmin
            .from('users')
            .update({
                two_factor_code: null,
                two_factor_expiry: null
            })
            .eq('id', user.id);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
