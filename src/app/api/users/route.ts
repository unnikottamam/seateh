import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import crypto from "crypto";

export async function GET() {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        const role = (session?.user as any)?.role;
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const users = await prisma.user.findMany({
            select: { id: true, name: true, email: true, role: true, slug: true, emailVerified: true, createdAt: true },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(users);
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
    }
}

const createUserSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum(["ADMIN", "SUPER_ADMIN", "ORGANIZATION"]),
    phone: z.string().optional(),
    address: z.string().optional(),
    slug: z.string().optional(),
});

export async function POST(req: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        const sessionRole = (session?.user as any)?.role;
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(sessionRole)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { name, email, password, role, phone, address, slug } = createUserSchema.parse(body);

        let resolvedSlug: string | null = null;
        if (role === 'ORGANIZATION') {
            const base = (slug || name)
                .toLowerCase().trim().replace(/[\s\W-]+/g, '-').replace(/^-+|-+$/g, '');
            const existingSlug = await prisma.user.findFirst({ where: { slug: base } });
            resolvedSlug = existingSlug ? `${base}-${Math.random().toString(36).substring(2, 6)}` : base;
        }

        const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
        if (existing) {
            return NextResponse.json({ message: "User already exists" }, { status: 409 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = crypto.randomUUID();

        const newUser = await prisma.user.create({
            data: {
                id: userId,
                name,
                email,
                role,
                slug: resolvedSlug,
                phone: role === 'ORGANIZATION' ? phone : null,
                address: role === 'ORGANIZATION' ? address : null,
                emailVerified: true,
                twoFactorEnabled: true,
                createdBy: session.user.id,
                updatedBy: session.user.id,
            },
            select: { id: true, name: true, email: true, role: true, createdAt: true }
        });

        // Create Better Auth account entry for credential login
        await prisma.account.create({
            data: {
                id: crypto.randomUUID(),
                accountId: userId,
                providerId: "credential",
                userId,
                password: hashedPassword,
                createdAt: new Date(),
                updatedAt: new Date(),
            }
        });

        return NextResponse.json(newUser, { status: 201 });
    } catch (error: any) {
        console.error("User creation error:", error);
        if (error instanceof z.ZodError) {
            return NextResponse.json({ message: error.issues[0].message }, { status: 400 });
        }
        return NextResponse.json({ message: error.message || "Internal Server Error" }, { status: 500 });
    }
}
