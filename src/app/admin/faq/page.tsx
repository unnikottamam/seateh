"use client"

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { StatusDialog, type StatusDialogType } from '@/components/ui/StatusDialog';

interface FaqTemplate {
    id: string;
    question: string;
    answer: string;
    required: boolean;
    sortOrder: number;
}

interface EditableRow extends FaqTemplate {
    isDirty: boolean;
    isSaving: boolean;
}

const EMPTY_NEW: Omit<EditableRow, 'id'> = {
    question: '',
    answer: '',
    required: false,
    sortOrder: 0,
    isDirty: false,
    isSaving: false,
};

export default function AdminFaqPage() {
    const [rows, setRows] = useState<EditableRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [newRow, setNewRow] = useState<Omit<EditableRow, 'id'> | null>(null);
    const [isCreating, setIsCreating] = useState(false);

    const [statusConfig, setStatusConfig] = useState<{
        open: boolean;
        type: StatusDialogType;
        title: string;
        description: string;
        onConfirm?: () => void;
    }>({ open: false, type: 'info', title: '', description: '' });

    const fetchTemplates = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/faq-templates');
            if (res.ok) {
                const data: FaqTemplate[] = await res.json();
                setRows(data.map(t => ({ ...t, isDirty: false, isSaving: false })));
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchTemplates(); }, []);

    const updateRow = (id: string, field: keyof FaqTemplate, value: any) => {
        setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value, isDirty: true } : r));
    };

    const saveRow = async (row: EditableRow) => {
        setRows(prev => prev.map(r => r.id === row.id ? { ...r, isSaving: true } : r));
        try {
            const res = await fetch(`/api/faq-templates/${row.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: row.question, answer: row.answer, required: row.required, sortOrder: row.sortOrder }),
            });
            if (res.ok) {
                setRows(prev => prev.map(r => r.id === row.id ? { ...r, isDirty: false, isSaving: false } : r));
            } else {
                const err = await res.json();
                setStatusConfig({ open: true, type: 'error', title: 'Save Failed', description: err.error || 'Failed to save.' });
                setRows(prev => prev.map(r => r.id === row.id ? { ...r, isSaving: false } : r));
            }
        } catch {
            setRows(prev => prev.map(r => r.id === row.id ? { ...r, isSaving: false } : r));
        }
    };

    const deleteRow = (id: string) => {
        setStatusConfig({
            open: true,
            type: 'confirm',
            title: 'Delete FAQ Item?',
            description: 'This will remove the template. Events that already saved this question will not be affected.',
            onConfirm: async () => {
                const res = await fetch(`/api/faq-templates/${id}`, { method: 'DELETE' });
                if (res.ok) {
                    setRows(prev => prev.filter(r => r.id !== id));
                } else {
                    setStatusConfig({ open: true, type: 'error', title: 'Delete Failed', description: 'Could not delete this item.' });
                }
            },
        });
    };

    const createRow = async () => {
        if (!newRow) return;
        if (!newRow.question.trim() || !newRow.answer.trim()) {
            setStatusConfig({ open: true, type: 'error', title: 'Validation Error', description: 'Question and answer cannot be empty.' });
            return;
        }
        setIsCreating(true);
        try {
            const res = await fetch('/api/faq-templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: newRow.question, answer: newRow.answer, required: newRow.required, sortOrder: rows.length }),
            });
            if (res.ok) {
                setNewRow(null);
                await fetchTemplates();
            } else {
                const err = await res.json();
                setStatusConfig({ open: true, type: 'error', title: 'Create Failed', description: err.error || 'Failed to create.' });
            }
        } finally {
            setIsCreating(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500 text-sm">Loading FAQ templates...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Event FAQ Templates</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Manage global FAQ items. Check <span className="text-emerald-400 font-semibold">Must Follow</span> to automatically display a question on every event page.
                    </p>
                </div>
                <Button className="gap-2" onClick={() => setNewRow({ ...EMPTY_NEW })}>
                    <Plus size={16} />
                    Add Question
                </Button>
            </div>

            <div className="rounded-2xl border border-neutral-800 overflow-hidden">
                {/* Header */}
                <div className="grid grid-cols-[1fr_1.6fr_160px_80px] gap-4 px-5 py-3 bg-neutral-900 border-b border-neutral-800">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Question</span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Default Answer / Info</span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 text-center">Must Follow</span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 text-right">Actions</span>
                </div>

                {/* New row */}
                {newRow && (
                    <div className="grid grid-cols-[1fr_1.6fr_160px_80px] gap-4 px-5 py-4 bg-emerald-500/5 border-b border-emerald-500/20 items-start">
                        <Input
                            placeholder="e.g. Age Requirement"
                            value={newRow.question}
                            onChange={(e) => setNewRow(prev => prev ? { ...prev, question: e.target.value } : prev)}
                            className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            autoFocus
                        />
                        <textarea
                            placeholder="Default answer shown to attendees..."
                            value={newRow.answer}
                            onChange={(e) => setNewRow(prev => prev ? { ...prev, answer: e.target.value } : prev)}
                            rows={2}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white placeholder:text-neutral-500 px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                        <div className="flex flex-col items-center justify-center gap-1 pt-1">
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={newRow.required}
                                    onChange={(e) => setNewRow(prev => prev ? { ...prev, required: e.target.checked } : prev)}
                                    className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                                />
                                <span className="text-xs text-gray-400 group-hover:text-white transition-colors select-none">Required</span>
                            </label>
                            {newRow.required && (
                                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">All events</span>
                            )}
                        </div>
                        <div className="flex items-center justify-end gap-1 pt-1">
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-gray-500 hover:text-white"
                                onClick={() => setNewRow(null)}
                                disabled={isCreating}
                            >
                                ✕
                            </Button>
                            <Button
                                size="icon"
                                className="h-8 w-8 bg-emerald-600 hover:bg-emerald-700"
                                onClick={createRow}
                                disabled={isCreating}
                            >
                                {isCreating ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Existing rows */}
                {rows.length === 0 && !newRow ? (
                    <div className="px-5 py-12 text-center text-gray-500 text-sm">
                        No FAQ templates yet. Click <span className="text-white font-semibold">Add Question</span> to create one.
                    </div>
                ) : (
                    rows.map((row, idx) => (
                        <div
                            key={row.id}
                            className={`grid grid-cols-[1fr_1.6fr_160px_80px] gap-4 px-5 py-4 items-start transition-colors ${idx < rows.length - 1 ? 'border-b border-neutral-800' : ''} ${row.isDirty ? 'bg-yellow-500/5' : 'hover:bg-white/[0.02]'}`}
                        >
                            <Input
                                value={row.question}
                                onChange={(e) => updateRow(row.id, 'question', e.target.value)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                            <textarea
                                value={row.answer}
                                onChange={(e) => updateRow(row.id, 'answer', e.target.value)}
                                rows={2}
                                className="w-full bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white placeholder:text-neutral-500 px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                            />
                            <div className="flex flex-col items-center justify-center gap-1 pt-1">
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={row.required}
                                        onChange={(e) => updateRow(row.id, 'required', e.target.checked)}
                                        className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                                    />
                                    <span className="text-xs text-gray-400 group-hover:text-white transition-colors select-none">Required</span>
                                </label>
                                {row.required && (
                                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">All events</span>
                                )}
                            </div>
                            <div className="flex items-center justify-end gap-1 pt-1">
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                                    onClick={() => deleteRow(row.id)}
                                    disabled={row.isSaving}
                                >
                                    <Trash2 size={14} />
                                </Button>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className={`h-8 w-8 transition-colors ${row.isDirty ? 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10' : 'text-gray-600 cursor-default'}`}
                                    onClick={() => row.isDirty && saveRow(row)}
                                    disabled={!row.isDirty || row.isSaving}
                                    title={row.isDirty ? 'Save changes' : 'No changes'}
                                >
                                    {row.isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                </Button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <p className="text-xs text-gray-600 px-1">
                Rows highlighted in yellow have unsaved changes. Click the save icon to apply.
            </p>

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </div>
    );
}
