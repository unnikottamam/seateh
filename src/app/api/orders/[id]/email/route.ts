import { NextResponse } from 'next/server';
import { sendOrderConfirmationEmail } from '@/lib/emailService';
import prisma from '@/lib/prisma';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(request: Request, { params }: { params: { id: string } }) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session || (session?.user as any)?.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = params;

        const order = await prisma.order.findUnique({
            where: { id },
            select: { email: true }
        });

        if (!order || !order.email) {
            return NextResponse.json({ error: 'Order or email not found' }, { status: 404 });
        }

        const success = await sendOrderConfirmationEmail(id, order.email);

        if (success) {
            return NextResponse.json({ success: true, message: 'Email resent successfully' });
        } else {
            return NextResponse.json({ error: 'Failed to resend email' }, { status: 500 });
        }
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
