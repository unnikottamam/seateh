import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id } = params;

        const location = await prisma.location.findUnique({ where: { id } });
        if (!location) return NextResponse.json({ error: 'Location not found' }, { status: 404 });

        // ORGANIZATION can only publish their own locations
        if ((session?.user as any)?.role === 'ORGANIZATION' && location.createdBy !== session.user.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        if ((location as any).status === 'PUBLISHED') {
            return NextResponse.json({ error: 'Location is already published and cannot be unpublished.' }, { status: 400 });
        }

        const updated = await prisma.location.update({
            where: { id },
            data: { status: 'PUBLISHED', updatedBy: session.user.id } as any,
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
