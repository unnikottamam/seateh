import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { twoFactor } from "better-auth/plugins";
import prisma from "./prisma";
import { mailer } from "./mailer";
import bcrypt from "bcryptjs";

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),

    secret: process.env.BETTER_AUTH_SECRET!,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    trustedOrigins: [process.env.BETTER_AUTH_URL || "http://localhost:3000"],


    emailAndPassword: {
        enabled: true,
        requireEmailVerification: true,
        password: {
            hash: (password) => bcrypt.hash(password, 10),
            verify: ({ hash, password }) => bcrypt.compare(password, hash),
        },
        sendResetPassword: async ({ user, url }) => {
            await mailer.sendPasswordReset(user.email, url);
        },
    },

    emailVerification: {
        sendVerificationEmail: async ({ user, url }) => {
            // Better Auth generates a URL like /api/auth/verify-email?token=...
            // Rewrite it to our custom page so we control the post-verification UX
            const token = new URL(url).searchParams.get("token");
            const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";
            const customUrl = `${baseURL}/verify-email?token=${token}`;
            await mailer.sendVerification(user.email, user.name || "", customUrl);
        },
        sendOnSignUp: true,
        autoSignInAfterVerification: false,
    },

    plugins: [
        twoFactor({
            otpOptions: {
                async sendOTP({ user, otp }) {
                    await mailer.sendOTP(user.email, otp);
                },
            },
        }),
    ],

    user: {
        additionalFields: {
            role: {
                type: "string",
                defaultValue: "ORGANIZATION",
                input: false,
            },
            phone: {
                type: "string",
                required: false,
                input: true,
            },
            address: {
                type: "string",
                required: false,
                input: true,
            },
            slug: {
                type: "string",
                required: false,
                input: false,
            },
        },
    },

    databaseHooks: {
        user: {
            create: {
                after: async (user) => {
                    try {
                        let slug: string | null = null;
                        const role = (user as any).role ?? "ORGANIZATION";

                        if (role === "ORGANIZATION" && user.name) {
                            const base = user.name
                                .toLowerCase()
                                .trim()
                                .replace(/[\s\W-]+/g, "-")
                                .replace(/^-+|-+$/g, "");
                            // Try base slug first, then base-1, base-2, ...
                            const baseExists = await prisma.user.findFirst({ where: { slug: base } });
                            if (!baseExists) {
                                slug = base;
                            } else {
                                let counter = 1;
                                while (true) {
                                    const candidate = `${base}-${counter}`;
                                    const exists = await prisma.user.findFirst({ where: { slug: candidate } });
                                    if (!exists) { slug = candidate; break; }
                                    counter++;
                                }
                            }
                        }

                        await prisma.user.update({
                            where: { id: user.id },
                            data: {
                                twoFactorEnabled: true,
                                ...(slug !== null && { slug }),
                            },
                        });
                    } catch (err) {
                        // Log but don't fail registration over post-create enrichment
                        console.error("[auth] databaseHooks.user.create.after failed:", err);
                    }
                },
            },
        },
    },

    session: {
        expiresIn: 60 * 60 * 24 * 7,
        updateAge: 60 * 60 * 24,
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60,
        },
    },
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;
