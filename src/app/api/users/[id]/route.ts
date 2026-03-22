import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
    const session = await auth.api.getSession({ headers: await headers() });
    const role = (session?.user as any)?.role;
    if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { id: params.id },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            slug: true,
            phone: true,
            address: true,
            emailVerified: true,
            createdAt: true,
        },
    });

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    return NextResponse.json(user);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
    const session = await auth.api.getSession({ headers: await headers() });
    const role = (session?.user as any)?.role;
    if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = { updatedBy: session.user.id };

    if (body.verify === true) {
        data.emailVerified = true;
    } else if (body.verify === false) {
        data.emailVerified = false;
    }

    const user = await prisma.user.update({
        where: { id: params.id },
        data,
        select: { id: true, name: true, email: true, emailVerified: true },
    });

    return NextResponse.json(user);
}
