"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

export interface CalendarProps {
    selectedDate?: Date
    onSelect?: (date: Date) => void
    className?: string
}

const Calendar: React.FC<CalendarProps> = ({ selectedDate, onSelect, className }) => {
    const [viewDate, setViewDate] = React.useState(selectedDate || new Date())

    const daysInMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    }

    const firstDayOfMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
    }

    const days = Array.from({ length: daysInMonth(viewDate) }, (_, i) => i + 1)
    const padding = Array.from({ length: firstDayOfMonth(viewDate) }, (_, i) => i)

    const prevMonth = () => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
    }

    const nextMonth = () => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))
    }

    const isToday = (day: number) => {
        const today = new Date()
        return today.getDate() === day &&
            today.getMonth() === viewDate.getMonth() &&
            today.getFullYear() === viewDate.getFullYear()
    }

    const isSelected = (day: number) => {
        return selectedDate?.getDate() === day &&
            selectedDate?.getMonth() === viewDate.getMonth() &&
            selectedDate?.getFullYear() === viewDate.getFullYear()
    }

    return (
        <div className={cn("p-4 w-72", className)}>
            <div className="flex items-center justify-between mb-4">
                <button
                    type="button"
                    onClick={prevMonth}
                    className="p-1 hover:bg-neutral-800 rounded-lg transition-colors text-gray-400"
                >
                    <ChevronLeft size={20} />
                </button>
                <h3 className="font-black uppercase tracking-[0.2em] text-xs text-white">
                    {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h3>
                <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1 hover:bg-neutral-800 rounded-lg transition-colors text-gray-400"
                >
                    <ChevronRight size={20} />
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <div key={`${d}-${i}`} className="text-center text-[10px] font-black text-emerald-500/50 py-1">
                        {d}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {padding.map((_, i) => (
                    <div key={`pad-${i}`} />
                ))}
                {days.map((d) => (
                    <button
                        key={d}
                        type="button"
                        onClick={() => {
                            const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), d)
                            onSelect?.(date)
                        }}
                        className={cn(
                            "h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all hover:bg-white/5",
                            isSelected(d) ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/30 font-black" : "text-gray-400",
                            isToday(d) && !isSelected(d) ? "border border-emerald-500/30 text-emerald-400" : ""
                        )}
                    >
                        {d}
                    </button>
                ))}
            </div>
        </div>
    )
}

export default Calendar
