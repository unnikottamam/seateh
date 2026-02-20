import CredentialsProvider from "next-auth/providers/credentials";
import { supabaseAdmin } from "@/lib/supabase";
import bcrypt from "bcryptjs";

export const authOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null;

                const { data: user } = await supabaseAdmin
                    .from('users')
                    .select('*')
                    .eq('email', credentials.email)
                    .single();

                if (!user) return null;

                const passwordsMatch = await bcrypt.compare(credentials.password, user.password);
                if (!passwordsMatch) return null;

                // Enforce email verification
                if (!user.email_verified) {
                    throw new Error("EMAIL_NOT_VERIFIED");
                }

                // Trigger 2FA
                const twoFactorCode = Math.floor(100000 + Math.random() * 900000).toString();
                const expiry = new Date(Date.now() + 600000).toISOString(); // 10 mins

                await supabaseAdmin
                    .from('users')
                    .update({ two_factor_code: twoFactorCode, two_factor_expiry: expiry })
                    .eq('email', user.email);

                // Send 2FA Email
                const { mailer } = require('@/lib/mailer');
                await mailer.sendOTP(user.email, twoFactorCode);

                return {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    requiresTwoFactor: true
                };
            }
        })
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.role = user.role;
                token.id = user.id;
                token.requiresTwoFactor = user.requiresTwoFactor;
            }
            return token;
        },
        async session({ session, token }) {
            if (session?.user) {
                session.user.role = token.role;
                session.user.id = token.id;
                session.user.requiresTwoFactor = token.requiresTwoFactor;
            }
            return session;
        }
    },
    pages: {
        signIn: '/login',
    },
    secret: process.env.NEXTAUTH_SECRET,
};
