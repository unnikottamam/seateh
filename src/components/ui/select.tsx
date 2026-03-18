"use client"

import * as React from "react"
import { ChevronDown, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { Popover } from "@/components/ui/popover"

export interface SelectOption {
    label: string
    value: string
}

export interface SelectProps {
    value: string
    onValueChange: (value: string) => void
    placeholder?: string
    options: SelectOption[]
    className?: string
    disabled?: boolean
}

const Select: React.FC<SelectProps> = ({ 
    value, 
    onValueChange, 
    placeholder, 
    options, 
    className, 
    disabled 
}) => {
    const [open, setOpen] = React.useState(false)
    const selectedOption = options.find(opt => opt.value === value)

    const trigger = (
        <button
            type="button"
            className={cn(
                "flex h-10 w-full items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2 text-sm text-white transition-all hover:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-50",
                !value && "text-gray-600",
                className
            )}
            disabled={disabled}
        >
            <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
            <ChevronDown className="h-4 w-4 opacity-50 transition-transform duration-200" style={{ transform: open ? 'rotate(180deg)' : 'none' }} />
        </button>
    )

    return (
        <div className={cn("relative w-full", className)}>
            <Popover
                trigger={trigger}
                open={open}
                onOpenChange={setOpen}
            >
                <div
                    onMouseDown={(e) => e.stopPropagation()}
                    className="w-full min-w-[var(--radix-popover-trigger-width)] max-h-60 overflow-auto p-1 bg-neutral-950 border border-neutral-800 shadow-2xl rounded-xl"
                >
                    <div className="space-y-1">
                        {options.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                className={cn(
                                    "relative flex w-full cursor-default select-none items-center rounded-lg py-2 pl-8 pr-4 text-sm outline-none transition-colors text-gray-400 hover:bg-white/5 hover:text-white text-left",
                                    value === opt.value && "bg-emerald-500/10 text-emerald-400 font-bold"
                                )}
                                onClick={() => {
                                    onValueChange(opt.value)
                                    setOpen(false)
                                }}
                            >
                                <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                                    {value === opt.value && <Check className="h-4 w-4" />}
                                </span>
                                <span className="truncate">{opt.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </Popover>
        </div>
    )
}

export { Select }
