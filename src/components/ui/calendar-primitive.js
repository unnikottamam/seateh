"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export default function Calendar({ selectedDate, onSelect, className }) {
    const [viewDate, setViewDate] = React.useState(selectedDate || new Date())

    const daysInMonth = (month, year) => new Date(year, month + 1, 0).getDate()
    const firstDayOfMonth = (month, year) => new Date(year, month, 1).getDay()

    const month = viewDate.getMonth()
    const year = viewDate.getFullYear()

    const days = []
    const totalDays = daysInMonth(month, year)
    const firstDay = firstDayOfMonth(month, year)

    // Previous month padding
    for (let i = 0; i < firstDay; i++) {
        days.push(<div key={`prev-${i}`} className="h-9 w-9" />)
    }

    // Days of the month
    for (let d = 1; d <= totalDays; d++) {
        const date = new Date(year, month, d)
        const isSelected = selectedDate &&
            date.getDate() === selectedDate.getDate() &&
            date.getMonth() === selectedDate.getMonth() &&
            date.getFullYear() === selectedDate.getFullYear()

        const isToday = new Date().toDateString() === date.toDateString()

        days.push(
            <button
                key={d}
                type="button"
                onClick={() => onSelect(date)}
                className={cn(
                    "h-9 w-9 rounded-lg text-sm transition-all flex items-center justify-center",
                    isSelected ? "bg-blue-600 text-white font-bold" : "hover:bg-neutral-800 text-gray-300",
                    isToday && !isSelected && "text-blue-500 font-bold border border-blue-500/30"
                )}
            >
                {d}
            </button>
        )
    }

    const nextMonth = () => setViewDate(new Date(year, month + 1, 1))
    const prevMonth = () => setViewDate(new Date(year, month - 1, 1))

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ]

    return (
        <div className={cn("p-3 bg-neutral-900", className)}>
            <div className="flex items-center justify-between mb-4">
                <button
                    type="button"
                    onClick={prevMonth}
                    className="p-1 hover:bg-neutral-800 rounded-md text-gray-400"
                >
                    <ChevronLeft size={18} />
                </button>
                <span className="text-sm font-bold text-white">
                    {monthNames[month]} {year}
                </span>
                <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1 hover:bg-neutral-800 rounded-md text-gray-400"
                >
                    <ChevronRight size={18} />
                </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(day => (
                    <div key={day} className="text-[10px] font-bold text-gray-500 uppercase">
                        {day}
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
                {days}
            </div>
        </div>
    )
}
