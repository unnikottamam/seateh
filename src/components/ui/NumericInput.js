"use client"

import * as React from "react"
import { Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const NumericInput = React.forwardRef(({ className, value, onChange, min, max, step = 1, ...props }, ref) => {
    const handleIncrement = () => {
        const newValue = Math.min((value || 0) + step, max !== undefined ? max : Infinity)
        onChange?.(newValue)
    }

    const handleDecrement = () => {
        const newValue = Math.max((value || 0) - step, min !== undefined ? min : -Infinity)
        onChange?.(newValue)
    }

    const handleChange = (e) => {
        const val = parseInt(e.target.value) || 0
        onChange?.(val)
    }

    return (
        <div className={cn(
            "relative flex items-center min-w-[120px] bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden focus-within:ring-1 focus-within:ring-emerald-500/50 focus-within:border-emerald-500/50 transition-all",
            className
        )}>
            <button
                type="button"
                className="absolute left-0 h-full px-3 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 transition-all disabled:opacity-20 disabled:hover:bg-transparent"
                onClick={handleDecrement}
                disabled={min !== undefined && value <= min}
            >
                <Minus size={14} strokeWidth={3} />
            </button>
            <Input
                type="number"
                ref={ref}
                value={value}
                onChange={handleChange}
                className="h-10 w-full bg-transparent border-none text-center font-black text-sm focus-visible:ring-0 focus-visible:ring-offset-0 px-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                {...props}
            />
            <button
                type="button"
                className="absolute right-0 h-full px-3 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/5 transition-all disabled:opacity-20 disabled:hover:bg-transparent"
                onClick={handleIncrement}
                disabled={max !== undefined && value >= max}
            >
                <Plus size={14} strokeWidth={3} />
            </button>
        </div>
    )
})
NumericInput.displayName = "NumericInput"

export { NumericInput }
