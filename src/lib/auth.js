import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/lib/prisma";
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

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email }
                });

                if (!user) return null;

                const passwordsMatch = await bcrypt.compare(credentials.password, user.password);
                if (!passwordsMatch) return null;

                // Enforce email verification
                if (!user.emailVerified) {
                    throw new Error("EMAIL_NOT_VERIFIED");
                }

                // Trigger 2FA
                const twoFactorCode = Math.floor(100000 + Math.random() * 900000).toString();
                const expiry = new Date(Date.now() + 600000).toISOString(); // 10 mins

                await prisma.user.update({
                    where: { email: user.email },
                    data: { twoFactorCode: twoFactorCode, twoFactorExpiry: expiry }
                });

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
