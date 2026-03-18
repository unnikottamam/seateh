import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            role: string;
            requiresTwoFactor?: boolean;
        } & DefaultSession["user"]
    }

    interface User {
        id: string;
        role: string;
        requiresTwoFactor?: boolean;
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string;
        role: string;
        requiresTwoFactor?: boolean;
    }
}

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
                otp: { label: "OTP", type: "text" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null;

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email }
                });

                if (!user || !user.password) return null;

                const passwordsMatch = await bcrypt.compare(credentials.password, user.password);

                if (!passwordsMatch) {
                    return null;
                }

                // Enforce email verification
                if (!user.emailVerified) {
                    throw new Error("EMAIL_NOT_VERIFIED");
                }

                // If OTP is provided, verify it
                if (credentials.otp) {
                    const savedCode = user.twoFactorCode?.toString().trim();
                    const providedCode = credentials.otp?.toString().trim();
                    const now = new Date();
                    const expiry = user.twoFactorExpiry ? new Date(user.twoFactorExpiry) : null;

                    if (savedCode !== providedCode || !expiry || expiry < now) {
                        throw new Error("INVALID_OTP");
                    }

                    // Clear code after successful verification
                    await prisma.user.update({
                        where: { id: user.id },
                        data: { twoFactorCode: null, twoFactorExpiry: null }
                    });

                    return {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        role: user.role
                    };
                }

                // Trigger 2FA
                const twoFactorCode = Math.floor(100000 + Math.random() * 900000).toString();
                const expiry = new Date(Date.now() + 600000).toISOString(); // 10 mins

                await prisma.user.update({
                    where: { email: user.email },
                    data: { twoFactorCode: twoFactorCode, twoFactorExpiry: expiry }
                });

                // Send 2FA Email
                // Using dynamic import to avoid circular dependency or issues with CJS mailer
                const { mailer } = await import('@/lib/mailer');
                await mailer.sendOTP(user.email, twoFactorCode);

                throw new Error("2FA_REQUIRED");
            }
        })
    ],
    callbacks: {
        async jwt({ token, user }: any) {
            if (user) {
                token.role = user.role;
                token.id = user.id;
                token.requiresTwoFactor = user.requiresTwoFactor;
            }
            return token;
        },
        async session({ session, token }: any) {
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
