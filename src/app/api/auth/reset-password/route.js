import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import bcrypt from "bcryptjs";

export async function POST(request) {
    try {
        const { token, password } = await request.json();

        if (!token || !password) {
            return NextResponse.json({ error: 'Missing token or password' }, { status: 400 });
        }

        // Find user by reset token
        const { data: user } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('reset_token', token)
            .single();

        if (!user) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
        }

        // Check expiry (if implemented in DB, otherwise check timestamp)
        if (user.reset_token_expiry && new Date(user.reset_token_expiry) < new Date()) {
            return NextResponse.json({ error: 'Token expired' }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const { error: updateError } = await supabaseAdmin
            .from('users')
            .update({
                password: hashedPassword,
                reset_token: null,
                reset_token_expiry: null
            })
            .eq('id', user.id);

        if (updateError) throw updateError;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
