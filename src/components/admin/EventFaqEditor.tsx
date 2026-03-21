"use client"

import { useEffect, useState } from "react";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

export interface FaqItem {
    question: string;
    answer: string;
}

interface FaqTemplate {
    id: string;
    question: string;
    answer: string;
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
        ...templates.map(t => ({ label: t.question, value: t.id })),
        { label: '+ Custom Question', value: '__custom__' },
    ];

    const handleAdd = (selected: string) => {
        if (!selected) return;
        if (selected === '__custom__') {
            onChange([...value, { question: '', answer: '' }]);
            return;
        }
        const template = templates.find(t => t.id === selected);
        if (template) {
            onChange([...value, { question: template.question, answer: template.answer }]);
        }
    };

    const update = (index: number, field: keyof FaqItem, val: string) => {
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
