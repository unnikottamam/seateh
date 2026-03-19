import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const where: any = {};
        if (session.user.role === 'ORGANIZATION') {
            where.createdBy = session.user.id;
        }

        const locations = await prisma.location.findMany({
            where,
            orderBy: { createdAt: 'desc' }
        });
        return NextResponse.json(locations);
    } catch (error) {
        console.error('Error fetching locations:', error);
        return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const location = await prisma.location.create({
            data: {
                id: 'loc_' + Math.random().toString(36).substring(2, 7),
                name: body.name,
                address: body.address,
                eventName: body.eventName || body.name,
                rows: body.rows,
                cols: body.cols,
                sections: body.sections,
                seatingMap: body.seatingMap,
                levels: body.levels,
                createdBy: session.user.id,
                updatedBy: session.user.id,
            },
        });

        return NextResponse.json(location);
    } catch (error: any) {
        console.error('Error creating location:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
