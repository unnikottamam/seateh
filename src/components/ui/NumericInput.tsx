"use client"

import * as React from "react"
import { Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

export interface NumericInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
    value: number
    onChange?: (value: number) => void
    min?: number
    max?: number
    step?: number
}

const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
    ({ className, value, onChange, min, max, step = 1, ...props }, ref) => {
        const handleIncrement = () => {
            const newValue = Math.min((value || 0) + step, max !== undefined ? max : Infinity)
            onChange?.(newValue)
        }

        const handleDecrement = () => {
            const newValue = Math.max((value || 0) - step, min !== undefined ? min : -Infinity)
            onChange?.(newValue)
        }

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = parseInt(e.target.value) || 0
            onChange?.(val)
        }

        const handleBlur = () => {
            if (min !== undefined && value < min) onChange?.(min)
            else if (max !== undefined && value > max) onChange?.(max)
        }

        const isBelowMin = min !== undefined && value < min;

        return (
            <div className={cn(
                "relative flex items-center min-w-[120px] bg-neutral-950 border rounded-xl overflow-hidden focus-within:ring-1 transition-all",
                isBelowMin
                    ? "border-red-500/70 focus-within:ring-red-500/40 focus-within:border-red-500/70"
                    : "border-neutral-800 focus-within:ring-emerald-500/50 focus-within:border-emerald-500/50",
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
                    {...props}
                    type="number"
                    ref={ref}
                    value={value}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className="h-10 w-full bg-transparent border-none text-center font-black text-sm focus-visible:ring-0 focus-visible:ring-offset-0 px-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
    }
)
NumericInput.displayName = "NumericInput"

export { NumericInput }
