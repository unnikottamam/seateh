/**
 * GET  /api/admin/tax-rates  — return all tax rates (seeds defaults if empty)
 * PUT  /api/admin/tax-rates  — upsert one or more tax rates
 *
 * Accessible by ADMIN and SUPER_ADMIN only.
 * Organizations can GET (read-only) for checkout display.
 */

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

// ── Canadian tax rates (2025/2026) ────────────────────────────────────────────
const DEFAULT_TAX_RATES = [
    { provinceCode: 'AB', provinceName: 'Alberta',                    gstRate: 5,    pstRate: 0,     hstRate: 0,    qstRate: 0,     totalRate: 5,      notes: 'GST only' },
    { provinceCode: 'BC', provinceName: 'British Columbia',           gstRate: 5,    pstRate: 7,     hstRate: 0,    qstRate: 0,     totalRate: 12,     notes: 'GST + PST' },
    { provinceCode: 'MB', provinceName: 'Manitoba',                   gstRate: 5,    pstRate: 7,     hstRate: 0,    qstRate: 0,     totalRate: 12,     notes: 'GST + PST' },
    { provinceCode: 'NB', provinceName: 'New Brunswick',              gstRate: 0,    pstRate: 0,     hstRate: 15,   qstRate: 0,     totalRate: 15,     notes: 'HST' },
    { provinceCode: 'NL', provinceName: 'Newfoundland and Labrador',  gstRate: 0,    pstRate: 0,     hstRate: 15,   qstRate: 0,     totalRate: 15,     notes: 'HST' },
    { provinceCode: 'NS', provinceName: 'Nova Scotia',                gstRate: 0,    pstRate: 0,     hstRate: 15,   qstRate: 0,     totalRate: 15,     notes: 'HST' },
    { provinceCode: 'NT', provinceName: 'Northwest Territories',      gstRate: 5,    pstRate: 0,     hstRate: 0,    qstRate: 0,     totalRate: 5,      notes: 'GST only' },
    { provinceCode: 'NU', provinceName: 'Nunavut',                    gstRate: 5,    pstRate: 0,     hstRate: 0,    qstRate: 0,     totalRate: 5,      notes: 'GST only' },
    { provinceCode: 'ON', provinceName: 'Ontario',                    gstRate: 0,    pstRate: 0,     hstRate: 13,   qstRate: 0,     totalRate: 13,     notes: 'HST' },
    { provinceCode: 'PE', provinceName: 'Prince Edward Island',       gstRate: 0,    pstRate: 0,     hstRate: 15,   qstRate: 0,     totalRate: 15,     notes: 'HST' },
    { provinceCode: 'QC', provinceName: 'Quebec',                     gstRate: 5,    pstRate: 0,     hstRate: 0,    qstRate: 9.975, totalRate: 14.975, notes: 'GST + QST' },
    { provinceCode: 'SK', provinceName: 'Saskatchewan',               gstRate: 5,    pstRate: 6,     hstRate: 0,    qstRate: 0,     totalRate: 11,     notes: 'GST + PST' },
    { provinceCode: 'YT', provinceName: 'Yukon',                      gstRate: 5,    pstRate: 0,     hstRate: 0,    qstRate: 0,     totalRate: 5,      notes: 'GST only' },
];

async function ensureDefaultRates() {
    const count = await prisma.$queryRaw<{ count: bigint }[]>`SELECT COUNT(*)::bigint as count FROM tax_rates`;
    if ((count[0]?.count ?? 0n) > 0n) return;

    // Seed defaults
    for (const r of DEFAULT_TAX_RATES) {
        await prisma.$executeRaw`
            INSERT INTO tax_rates (id, province_code, province_name, gst_rate, pst_rate, hst_rate, qst_rate, total_rate, notes, updated_at)
            VALUES (gen_random_uuid(), ${r.provinceCode}, ${r.provinceName}, ${r.gstRate}, ${r.pstRate}, ${r.hstRate}, ${r.qstRate}, ${r.totalRate}, ${r.notes}, NOW())
            ON CONFLICT (province_code) DO NOTHING
        `;
    }
}

export async function GET() {
    try {
        await ensureDefaultRates();
        const rates = await prisma.$queryRaw<any[]>`
            SELECT id, province_code as "provinceCode", province_name as "provinceName",
                   gst_rate as "gstRate", pst_rate as "pstRate", hst_rate as "hstRate",
                   qst_rate as "qstRate", total_rate as "totalRate", notes, updated_at as "updatedAt"
            FROM tax_rates
            ORDER BY province_name ASC
        `;
        return NextResponse.json(rates);
    } catch (error) {
        console.error('[tax-rates GET]', error);
        return NextResponse.json({ error: 'Failed to fetch tax rates' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        const role = (session?.user as any)?.role;
        if (!session || !['ADMIN', 'SUPER_ADMIN'].includes(role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const updates: {
            provinceCode: string;
            gstRate: number;
            pstRate: number;
            hstRate: number;
            qstRate: number;
            totalRate: number;
            notes?: string;
        }[] = Array.isArray(body) ? body : [body];

        for (const u of updates) {
            await prisma.$executeRaw`
                UPDATE tax_rates
                SET gst_rate    = ${u.gstRate},
                    pst_rate    = ${u.pstRate},
                    hst_rate    = ${u.hstRate},
                    qst_rate    = ${u.qstRate},
                    total_rate  = ${u.totalRate},
                    notes       = ${u.notes ?? null},
                    updated_by  = ${session.user.id},
                    updated_at  = NOW()
                WHERE province_code = ${u.provinceCode}
            `;
        }

        const rates = await prisma.$queryRaw<any[]>`
            SELECT id, province_code as "provinceCode", province_name as "provinceName",
                   gst_rate as "gstRate", pst_rate as "pstRate", hst_rate as "hstRate",
                   qst_rate as "qstRate", total_rate as "totalRate", notes, updated_at as "updatedAt"
            FROM tax_rates
            ORDER BY province_name ASC
        `;
        return NextResponse.json(rates);
    } catch (error) {
        console.error('[tax-rates PUT]', error);
        return NextResponse.json({ error: 'Failed to update tax rates' }, { status: 500 });
    }
}
