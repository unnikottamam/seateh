"use client"

import { useEffect, useState } from "react";
import { Select, type SelectOption } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, HelpCircle, Info, Calendar, Clock, MapPin, Ticket, Users, Shield, CreditCard, AlertCircle, CheckCircle, Ban, Camera, Music, Star, Gift, Phone, Baby, Car } from "lucide-react";

const FAQ_ICONS = [
    { name: 'HelpCircle', label: 'Help', Icon: HelpCircle },
    { name: 'Info', label: 'Info', Icon: Info },
    { name: 'Calendar', label: 'Date', Icon: Calendar },
    { name: 'Clock', label: 'Time', Icon: Clock },
    { name: 'MapPin', label: 'Location', Icon: MapPin },
    { name: 'Ticket', label: 'Ticket', Icon: Ticket },
    { name: 'Users', label: 'Age/Audience', Icon: Users },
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

function FaqIconPreview({ name }: { name?: string | null }) {
    const entry = FAQ_ICONS.find(i => i.name === name);
    const Icon = entry?.Icon ?? HelpCircle;
    return <Icon size={13} />;
}

const ICON_SELECT_OPTIONS: SelectOption[] = [
    { value: '', label: 'Default icon' },
    ...FAQ_ICONS.map(ic => ({ value: ic.name, label: ic.label })),
];

export interface FaqItem {
    question: string;
    answer: string;
    icon?: string | null;
}

interface FaqTemplate {
    id: string;
    question: string;
    answer: string;
    icon?: string | null;
    required: boolean;
}

interface EventFaqEditorProps {
    value: FaqItem[];
    onChange: (items: FaqItem[]) => void;
}

export default function EventFaqEditor({ value, onChange }: EventFaqEditorProps) {
    const [templates, setTemplates] = useState<FaqTemplate[]>([]);

    useEffect(() => {
        fetch('/api/faq-templates')
            .then(r => r.ok ? r.json() : [])
            .then(setTemplates)
            .catch(() => {});
    }, []);

    const selectOptions = [
        ...templates.filter(t => !t.required).map(t => ({ label: t.question, value: t.id })),
        { label: '+ Custom Question', value: '__custom__' },
    ];

    const handleAdd = (selected: string) => {
        if (!selected) return;
        if (selected === '__custom__') {
            onChange([...value, { question: '', answer: '', icon: null }]);
            return;
        }
        const template = templates.find(t => t.id === selected);
        if (template) {
            onChange([...value, { question: template.question, answer: template.answer, icon: template.icon ?? null }]);
        }
    };

    const update = (index: number, field: keyof FaqItem, val: string | null) => {
        onChange(value.map((item, i) => i === index ? { ...item, [field]: val } : item));
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };

    return (
        <div className="space-y-3">
            {value.map((item, i) => (
                <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 space-y-2">
                    <div className="flex items-center gap-2">
                        <Input
                            placeholder="Question"
                            value={item.question}
                            onChange={(e) => update(i, "question", e.target.value)}
                            className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(i)}
                            className="shrink-0 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                            <Trash2 size={14} />
                        </Button>
                    </div>
                    <textarea
                        placeholder="Answer / Info"
                        value={item.answer}
                        onChange={(e) => update(i, "answer", e.target.value)}
                        rows={3}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white placeholder:text-neutral-500 px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 shrink-0">Icon</span>
                        <span className="text-emerald-400 shrink-0"><FaqIconPreview name={item.icon} /></span>
                        <Select
                            value={item.icon || ''}
                            onValueChange={(v) => update(i, "icon", v || null)}
                            placeholder="Default icon"
                            options={ICON_SELECT_OPTIONS}
                            className="h-9 text-xs"
                            portal={false}
                        />
                    </div>
                </div>
            ))}

            <Select
                value=""
                onValueChange={handleAdd}
                placeholder="Add a question..."
                options={selectOptions}
                className="h-9"
            />
        </div>
    );
}
