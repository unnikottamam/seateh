"use client"

import { useEffect, useState } from 'react';
import { Loader2, Save, RotateCcw, Info, Percent } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface TaxRate {
    id: string;
    provinceCode: string;
    provinceName: string;
    gstRate: number;
    pstRate: number;
    hstRate: number;
    qstRate: number;
    totalRate: number;
    notes: string | null;
    updatedAt: string;
}

export default function TaxRatesPage() {
    const [rates, setRates] = useState<TaxRate[]>([]);
    const [edited, setEdited] = useState<Record<string, Partial<TaxRate>>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/admin/tax-rates')
            .then(r => r.json())
            .then(data => { setRates(data); setLoading(false); })
            .catch(() => { setError('Failed to load tax rates'); setLoading(false); });
    }, []);

    const getField = (code: string, field: keyof TaxRate, original: TaxRate) => {
        if (edited[code] && field in edited[code]) return edited[code][field as keyof Partial<TaxRate>];
        return original[field];
    };

    const setField = (code: string, field: keyof TaxRate, value: number | string) => {
        setEdited(prev => {
            const base = prev[code] ?? {};
            const next = { ...base, [field]: value };
            // Auto-compute totalRate
            const gst = field === 'gstRate' ? (value as number) : (next.gstRate ?? rates.find(r => r.provinceCode === code)?.gstRate ?? 0);
            const pst = field === 'pstRate' ? (value as number) : (next.pstRate ?? rates.find(r => r.provinceCode === code)?.pstRate ?? 0);
            const hst = field === 'hstRate' ? (value as number) : (next.hstRate ?? rates.find(r => r.provinceCode === code)?.hstRate ?? 0);
            const qst = field === 'qstRate' ? (value as number) : (next.qstRate ?? rates.find(r => r.provinceCode === code)?.qstRate ?? 0);
            next.totalRate = Math.round((gst + pst + hst + qst) * 1000) / 1000;
            return { ...prev, [code]: next };
        });
    };

    const hasChanges = Object.keys(edited).length > 0;

    const handleSave = async () => {
        setSaving(true);
        setError('');
        try {
            const updates = Object.entries(edited).map(([code, changes]) => {
                const original = rates.find(r => r.provinceCode === code)!;
                return {
                    provinceCode: code,
                    gstRate: changes.gstRate ?? original.gstRate,
                    pstRate: changes.pstRate ?? original.pstRate,
                    hstRate: changes.hstRate ?? original.hstRate,
                    qstRate: changes.qstRate ?? original.qstRate,
                    totalRate: changes.totalRate ?? original.totalRate,
                    notes: changes.notes ?? original.notes ?? undefined,
                };
            });

            const res = await fetch('/api/admin/tax-rates', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates),
            });

            if (!res.ok) throw new Error('Save failed');

            const updated: TaxRate[] = await res.json();
            setRates(updated);
            setEdited({});
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            setError('Failed to save changes. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => setEdited({});

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h1 className="text-2xl font-black text-white tracking-tight">Tax Rates</h1>
                    <p className="text-sm text-gray-400 mt-1">
                        Manage Canadian provincial tax rates applied at checkout. These rates are used when organizers set tax to be paid by the attendee.
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {hasChanges && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleReset}
                            className="h-9 px-4 text-gray-400 hover:text-white gap-2"
                        >
                            <RotateCcw size={13} /> Reset
                        </Button>
                    )}
                    <Button
                        onClick={handleSave}
                        disabled={!hasChanges || saving}
                        size="sm"
                        className="h-9 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 disabled:opacity-50"
                    >
                        {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                        {saved ? 'Saved!' : 'Save Changes'}
                    </Button>
                </div>
            </div>

            {/* Info banner */}
            <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <Info size={15} className="text-blue-400 shrink-0 mt-0.5" />
                <p className="text-xs text-blue-300 leading-relaxed">
                    Rates are applied when an event's <strong>Tax Paid By</strong> is set to <strong>Attendee</strong>. Tax is calculated on (subtotal + platform fee).
                    These are the standard Canadian tax rates — update them if your jurisdiction has changed. Rates of 0% mean no tax is charged.
                </p>
            </div>

            {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm font-medium">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="animate-spin text-emerald-500" size={24} />
                </div>
            ) : (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 overflow-hidden">
                    {/* Table header */}
                    <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1.2fr_1.5fr] gap-0 px-5 py-3 border-b border-neutral-800 bg-neutral-950">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Province</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">GST</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">PST</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">HST</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 text-center">QST</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 text-center">Total</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Notes</span>
                    </div>

                    {rates.map((rate, i) => {
                        const isDirty = !!edited[rate.provinceCode];
                        const gst = getField(rate.provinceCode, 'gstRate', rate) as number;
                        const pst = getField(rate.provinceCode, 'pstRate', rate) as number;
                        const hst = getField(rate.provinceCode, 'hstRate', rate) as number;
                        const qst = getField(rate.provinceCode, 'qstRate', rate) as number;
                        const total = getField(rate.provinceCode, 'totalRate', rate) as number;
                        const notes = getField(rate.provinceCode, 'notes', rate) as string;

                        return (
                            <div
                                key={rate.provinceCode}
                                className={`grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1.2fr_1.5fr] gap-0 px-5 py-3 items-center transition-colors ${
                                    isDirty ? 'bg-emerald-500/5 border-l-2 border-emerald-500/40' : ''
                                } ${i < rates.length - 1 ? 'border-b border-neutral-800/60' : ''}`}
                            >
                                <div>
                                    <span className="text-sm font-bold text-white">{rate.provinceName}</span>
                                    <span className="ml-2 text-[10px] font-black text-gray-600 uppercase tracking-widest">{rate.provinceCode}</span>
                                </div>

                                {(['gstRate', 'pstRate', 'hstRate', 'qstRate'] as const).map(field => (
                                    <div key={field} className="flex items-center justify-center">
                                        <div className="relative w-16">
                                            <Input
                                                type="number"
                                                min={0}
                                                max={30}
                                                step={0.001}
                                                value={getField(rate.provinceCode, field, rate) as number}
                                                onChange={e => setField(rate.provinceCode, field, parseFloat(e.target.value) || 0)}
                                                className="h-8 bg-neutral-800 border-neutral-700 text-white text-xs text-center rounded-lg px-2 pr-5 focus:ring-emerald-500/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                            <Percent size={9} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                                        </div>
                                    </div>
                                ))}

                                <div className="text-center">
                                    <span className={`text-sm font-black ${isDirty ? 'text-emerald-400' : 'text-white'}`}>
                                        {total}%
                                    </span>
                                </div>

                                <div>
                                    <input
                                        type="text"
                                        value={notes ?? ''}
                                        onChange={e => setField(rate.provinceCode, 'notes', e.target.value)}
                                        placeholder="—"
                                        className="w-full h-8 bg-neutral-800 border border-neutral-700 text-gray-400 text-xs rounded-lg px-2 focus:outline-none focus:border-neutral-600"
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Summary note */}
            <p className="text-[11px] text-gray-600 text-center">
                Changes apply to new orders only — existing orders are not retroactively affected.
            </p>
        </div>
    );
}
