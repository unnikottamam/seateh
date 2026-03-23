"use client"

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, Ticket } from "lucide-react";

export interface TicketType {
    name: string;
    price: number;
    maxTickets: number;
    description?: string;
}

interface EventTicketTypesEditorProps {
    value: TicketType[];
    onChange: (items: TicketType[]) => void;
}

export default function EventTicketTypesEditor({ value, onChange }: EventTicketTypesEditorProps) {
    const add = () => {
        onChange([...value, { name: "", price: 0, maxTickets: 100, description: "" }]);
    };

    const update = (index: number, field: keyof TicketType, val: string | number) => {
        onChange(value.map((item, i) => i === index ? { ...item, [field]: val } : item));
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };

    return (
        <div className="space-y-3">
            {value.map((item, i) => (
                <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 shrink-0">
                            <Ticket size={12} className="text-emerald-400" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">
                            Ticket Type {i + 1}
                        </span>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(i)}
                            className="ml-auto shrink-0 h-7 w-7 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                            <Trash2 size={13} />
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Name</label>
                            <Input
                                placeholder="VIP, Regular, Student..."
                                value={item.name}
                                onChange={(e) => update(i, "name", e.target.value)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Price ($)</label>
                            <Input
                                type="number"
                                min={0}
                                step={0.01}
                                placeholder="0.00"
                                value={item.price}
                                onChange={(e) => update(i, "price", parseFloat(e.target.value) || 0)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Max Tickets</label>
                            <Input
                                type="number"
                                min={1}
                                step={1}
                                placeholder="100"
                                value={item.maxTickets}
                                onChange={(e) => update(i, "maxTickets", parseInt(e.target.value) || 1)}
                                className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 block">Description (optional)</label>
                        <Input
                            placeholder="Front row access, meet & greet included..."
                            value={item.description || ""}
                            onChange={(e) => update(i, "description", e.target.value)}
                            className="h-9 bg-neutral-900 border-neutral-700 rounded-lg text-sm"
                        />
                    </div>
                </div>
            ))}

            <Button
                type="button"
                variant="ghost"
                onClick={add}
                className="w-full h-10 border border-dashed border-neutral-700 hover:border-emerald-500/50 rounded-xl text-gray-500 hover:text-emerald-400 text-xs font-bold uppercase tracking-widest transition-colors"
            >
                <Plus size={13} className="mr-2" />
                Add Ticket Type
            </Button>
        </div>
    );
}
