import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET() {
    try {
        const templates = await prisma.faqTemplate.findMany({
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        });
        return NextResponse.json(templates);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { question, answer, required, sortOrder } = body;

        if (!question?.trim() || !answer?.trim()) {
            return NextResponse.json({ error: 'Question and answer are required' }, { status: 400 });
        }

        const template = await prisma.faqTemplate.create({
            data: {
                question: question.trim(),
                answer: answer.trim(),
                required: !!required,
                sortOrder: sortOrder ?? 0,
                createdBy: session.user.id,
                updatedBy: session.user.id,
            },
        });

        return NextResponse.json(template);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
