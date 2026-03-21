"use client"

import * as React from "react"
import { Calendar as CalendarIcon, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { Popover } from "./popover"
import Calendar from "./calendar-primitive"
import { Select } from "./select"

export interface DateTimePickerProps {
    value?: string
    onChange: (value: string) => void
    label?: string
    error?: string
}

export default function DateTimePicker({ value, onChange, label, error }: DateTimePickerProps) {
    const [isOpen, setIsOpen] = React.useState(false)

    const current = value ? new Date(value) : new Date()

    const formattedDate = current.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    })
    const formattedTime = current.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    })

    const toLocalISOString = (date: Date) => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        return `${year}-${month}-${day}T${hours}:${minutes}`
    }

    const handleDateSelect = (newDate: Date) => {
        const updated = new Date(newDate)
        updated.setHours(current.getHours())
        updated.setMinutes(current.getMinutes())
        onChange(toLocalISOString(updated))
    }

    const handleTimeChange = (type: 'h' | 'm', val: string) => {
        const updated = new Date(current)
        if (type === 'h') updated.setHours(parseInt(val))
        if (type === 'm') updated.setMinutes(parseInt(val))
        onChange(toLocalISOString(updated))
    }

    return (
        <div className="space-y-2">
            {label && <label className="text-sm font-black uppercase tracking-widest text-gray-500 ml-1 italic">{label}</label>}

            <Popover
                open={isOpen}
                onOpenChange={setIsOpen}
                trigger={
                    <button
                        type="button"
                        className={cn(
                            "flex h-11 w-full items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2 text-sm text-white transition-all hover:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50",
                            !value && "text-gray-600",
                            error && "border-red-500/50 ring-1 ring-red-500/20"
                        )}
                    >
                        <div className="flex items-center gap-3">
                            <CalendarIcon size={16} className="text-emerald-500" />
                            <span className="font-bold tracking-tight">{value ? `${formattedDate} at ${formattedTime}` : "Select date & time"}</span>
                        </div>
                    </button>
                }
            >
                <div className="flex flex-col sm:flex-row bg-neutral-950 border border-neutral-800 rounded-2xl shadow-2xl" style={{ overflow: 'visible' }}>
                    <Calendar
                        selectedDate={current}
                        onSelect={handleDateSelect}
                        className="border-b sm:border-b-0 sm:border-r border-neutral-800"
                    />

                    <div className="p-4 w-full sm:w-64 bg-neutral-900/20" style={{ overflow: 'visible' }}>
                        <div className="flex items-center gap-2 mb-4 text-emerald-500/60">
                            <Clock size={16} />
                            <span className="text-[10px] font-black uppercase tracking-widest">Time Select</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2" style={{ overflow: 'visible' }}>
                            <div className="space-y-1 text-center" style={{ overflow: 'visible' }}>
                                <label className="text-[9px] text-gray-600 font-black uppercase tracking-tighter block mb-1">Hour</label>
                                <Select
                                    value={current.getHours().toString()}
                                    onValueChange={(val) => handleTimeChange('h', val)}
                                    options={Array.from({ length: 24 }).map((_, i) => ({
                                        label: i.toString().padStart(2, '0'),
                                        value: i.toString()
                                    }))}
                                    className="h-10"
                                    portal={false}
                                />
                            </div>
                            <div className="space-y-1 text-center" style={{ overflow: 'visible' }}>
                                <label className="text-[9px] text-gray-600 font-black uppercase tracking-tighter block mb-1">Min</label>
                                <Select
                                    value={(Math.floor(current.getMinutes() / 5) * 5).toString()}
                                    onValueChange={(val) => handleTimeChange('m', val)}
                                    options={Array.from({ length: 12 }).map((_, i) => ({
                                        label: (i * 5).toString().padStart(2, '0'),
                                        value: (i * 5).toString()
                                    }))}
                                    className="h-10"
                                    portal={false}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                onChange(toLocalISOString(current))
                                setIsOpen(false)
                            }}
                            className="w-full mt-6 h-12 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-xs font-black uppercase tracking-[0.2em] transition-all shadow-[0_10px_20px_-5px_rgba(16,185,129,0.3)] active:scale-95"
                        >
                            Confirm
                        </button>
                    </div>
                </div>
            </Popover>

            {error && <p className="text-red-500 text-[10px] font-bold uppercase tracking-tight mt-1 ml-1">{error}</p>}
        </div>
    )
}
