"use client"

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Plus, Trash2, Save, Loader2, HelpCircle, Info, Calendar, Clock, MapPin, Ticket, Users, Shield, CreditCard, AlertCircle, CheckCircle, Ban, Camera, Music, Star, Gift, Phone, Baby, Car } from 'lucide-react';
import { StatusDialog, type StatusDialogType } from '@/components/ui/StatusDialog';

const FAQ_ICONS = [
    { name: 'HelpCircle', label: 'Help', Icon: HelpCircle },
    { name: 'Info', label: 'Info', Icon: Info },
    { name: 'Calendar', label: 'Date', Icon: Calendar },
    { name: 'Clock', label: 'Time', Icon: Clock },
    { name: 'MapPin', label: 'Location', Icon: MapPin },
    { name: 'Ticket', label: 'Ticket', Icon: Ticket },
    { name: 'Users', label: 'Audience', Icon: Users },
    { name: 'Shield', label: 'Safety', Icon: Shield },
    { name: 'CreditCard', label: 'Payment', Icon: CreditCard },
    { name: 'AlertCircle', label: 'Warning', Icon: AlertCircle },
    { name: 'CheckCircle', label: 'Policy', Icon: CheckCircle },
    { name: 'Ban', label: 'Restriction', Icon: Ban },
    { name: 'Camera', label: 'Camera', Icon: Camera },
    { name: 'Music', label: 'Music', Icon: Music },
    { name: 'Star', label: 'Feature', Icon: Star },
    { name: 'Gift', label: 'Gift', Icon: Gift },
    { name: 'Phone', label: 'Contact', Icon: Phone },
    { name: 'Baby', label: 'Children', Icon: Baby },
    { name: 'Car', label: 'Parking', Icon: Car },
];

const ICON_SELECT_OPTIONS = [
    { value: '', label: 'Default' },
    ...FAQ_ICONS.map(ic => ({ value: ic.name, label: ic.label })),
];

function IconPicker({ value, onChange }: { value: string | null | undefined; onChange: (v: string | null) => void }) {
    const entry = FAQ_ICONS.find(i => i.name === value);
    const Icon = entry?.Icon ?? HelpCircle;
    return (
        <div className="flex items-center gap-1.5 shrink-0 w-44">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <Icon size={14} className="text-emerald-400" />
            </div>
            <Select
                value={value || ''}
                onValueChange={(v) => onChange(v || null)}
                placeholder="Default"
                options={ICON_SELECT_OPTIONS}
                className="h-8 text-xs"
                portal={true}
                dropdownMinWidth={200}
            />
        </div>
    );
}

interface FaqTemplate {
    id: string;
    question: string;
    answer: string;
    icon: string | null;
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
    icon: null,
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
                body: JSON.stringify({ question: row.question, answer: row.answer, icon: row.icon, required: row.required, sortOrder: row.sortOrder }),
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
                body: JSON.stringify({ question: newRow.question, answer: newRow.answer, icon: newRow.icon, required: newRow.required, sortOrder: rows.length }),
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
            <div className="flex flex-wrap gap-3 justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Event FAQ Templates</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Manage global FAQ items. Check <span className="text-emerald-400 font-semibold">Must Follow</span> to automatically display a question on every event page.
                    </p>
                </div>
                <Button className="gap-2 shrink-0" onClick={() => setNewRow({ ...EMPTY_NEW })}>
                    <Plus size={16} />
                    Add Question
                </Button>
            </div>

            <div className="rounded-2xl border border-neutral-800">
                {/* New row */}
                {newRow && (
                    <FaqItemRow
                        question={newRow.question}
                        answer={newRow.answer}
                        icon={newRow.icon}
                        required={newRow.required}
                        isDirty={false}
                        isSaving={isCreating}
                        isNew
                        onQuestionChange={(v) => setNewRow(prev => prev ? { ...prev, question: v } : prev)}
                        onAnswerChange={(v) => setNewRow(prev => prev ? { ...prev, answer: v } : prev)}
                        onIconChange={(v) => setNewRow(prev => prev ? { ...prev, icon: v } : prev)}
                        onRequiredChange={(v) => setNewRow(prev => prev ? { ...prev, required: v } : prev)}
                        onSave={createRow}
                        onDelete={() => setNewRow(null)}
                        hasBorder
                        autoFocus
                    />
                )}

                {rows.length === 0 && !newRow ? (
                    <div className="px-5 py-12 text-center text-gray-500 text-sm">
                        No FAQ templates yet. Click <span className="text-white font-semibold">Add Question</span> to create one.
                    </div>
                ) : (
                    rows.map((row, idx) => (
                        <FaqItemRow
                            key={row.id}
                            question={row.question}
                            answer={row.answer}
                            icon={row.icon}
                            required={row.required}
                            isDirty={row.isDirty}
                            isSaving={row.isSaving}
                            onQuestionChange={(v) => updateRow(row.id, 'question', v)}
                            onAnswerChange={(v) => updateRow(row.id, 'answer', v)}
                            onIconChange={(v) => updateRow(row.id, 'icon', v)}
                            onRequiredChange={(v) => updateRow(row.id, 'required', v)}
                            onSave={() => saveRow(row)}
                            onDelete={() => deleteRow(row.id)}
                            hasBorder={idx < rows.length - 1}
                        />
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

interface FaqItemRowProps {
    question: string;
    answer: string;
    icon: string | null;
    required: boolean;
    isDirty: boolean;
    isSaving: boolean;
    isNew?: boolean;
    hasBorder?: boolean;
    autoFocus?: boolean;
    onQuestionChange: (v: string) => void;
    onAnswerChange: (v: string) => void;
    onIconChange: (v: string | null) => void;
    onRequiredChange: (v: boolean) => void;
    onSave: () => void;
    onDelete: () => void;
}

function ActionButtons({ isNew, isDirty, isSaving, onDelete, onSave }: {
    isNew?: boolean; isDirty: boolean; isSaving: boolean;
    onDelete: () => void; onSave: () => void;
}) {
    return (
        <div className="flex items-center gap-1 shrink-0">
            <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                onClick={onDelete}
                disabled={isSaving}
                title={isNew ? 'Cancel' : 'Delete'}
            >
                {isNew ? <span className="text-sm leading-none">✕</span> : <Trash2 size={14} />}
            </Button>
            <Button
                size="icon"
                variant={isNew ? 'default' : 'ghost'}
                className={`h-8 w-8 ${isNew ? 'bg-emerald-600 hover:bg-emerald-700' : isDirty ? 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10' : 'text-gray-600 cursor-default'}`}
                onClick={() => (isNew || isDirty) && onSave()}
                disabled={isSaving || (!isNew && !isDirty)}
                title={isNew ? 'Create' : isDirty ? 'Save changes' : 'No changes'}
            >
                {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            </Button>
        </div>
    );
}

function FaqItemRow({
    question, answer, icon, required,
    isDirty, isSaving, isNew, hasBorder, autoFocus,
    onQuestionChange, onAnswerChange, onIconChange, onRequiredChange,
    onSave, onDelete,
}: FaqItemRowProps) {
    return (
        <div className={`px-4 py-4 space-y-3 transition-colors ${hasBorder ? 'border-b border-neutral-800' : ''} ${isNew ? 'bg-emerald-500/5 border-b border-emerald-500/20 rounded-t-2xl' : isDirty ? 'bg-yellow-500/5' : 'hover:bg-white/[0.02]'}`}>

            {/* Row 1: icon picker */}
            <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-16 shrink-0">Icon</span>
                <IconPicker value={icon} onChange={onIconChange} />
            </div>

            {/* Row 2: question */}
            <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-16 shrink-0">Question</span>
                <Input
                    placeholder="e.g. Age Requirement"
                    value={question}
                    onChange={(e) => onQuestionChange(e.target.value)}
                    className="h-8 bg-neutral-900 border-neutral-700 rounded-lg text-sm flex-1 min-w-0"
                    autoFocus={autoFocus}
                />
            </div>

            {/* Row 3: answer */}
            <div className="flex items-start gap-2">
                <span className="text-xs text-gray-500 w-16 shrink-0 pt-2">Answer</span>
                <textarea
                    placeholder="Default answer shown to attendees..."
                    value={answer}
                    onChange={(e) => onAnswerChange(e.target.value)}
                    rows={3}
                    className="flex-1 min-w-0 bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white placeholder:text-neutral-500 px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:rows-2"
                />
            </div>

            {/* Row 4: required toggle + actions */}
            <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer group select-none">
                    <input
                        type="checkbox"
                        checked={required}
                        onChange={(e) => onRequiredChange(e.target.checked)}
                        className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                    />
                    <span className="text-xs text-gray-400 group-hover:text-white transition-colors">Must Follow</span>
                    {required && <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">· All events</span>}
                </label>
                <ActionButtons isNew={isNew} isDirty={isDirty} isSaving={isSaving} onDelete={onDelete} onSave={onSave} />
            </div>
        </div>
    );
}
