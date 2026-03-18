"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Popover } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const PRESET_COLORS = [
    "#f59e0b", "#10b981", "#3b82f6", "#ef4444", "#8b5cf6", "#ec4899",
    "#ffffff", "#9ca3af", "#1f2937", "#000000", "#14b8a6", "#f97316"
]

export interface ColorPickerProps {
    className?: string
    value?: string
    onChange?: (value: string) => void
}

const ColorPicker = React.forwardRef<HTMLButtonElement, ColorPickerProps>(
    ({ className, value, onChange, ...props }, ref) => {
        const [isOpen, setIsOpen] = React.useState(false);

        const trigger = (
            <button
                ref={ref}
                type="button"
                className={cn(
                    "flex items-center gap-3 p-2 bg-neutral-950 border border-neutral-800 rounded-xl hover:border-neutral-700 transition-all text-left",
                    className
                )}
                {...props}
            >
                <div
                    className="w-6 h-6 rounded-lg shadow-inner ring-1 ring-white/10"
                    style={{ backgroundColor: value || "#3b82f6" }}
                />
                <span className="text-sm font-bold text-gray-400 font-mono tracking-tighter">
                    {value?.toUpperCase() || "#3B82F6"}
                </span>
            </button>
        );

        return (
            <Popover trigger={trigger} open={isOpen} onOpenChange={setIsOpen}>
                <div className="w-64 space-y-4 p-4">
                    <div className="grid grid-cols-4 gap-2">
                        {PRESET_COLORS.map((c) => (
                            <button
                                key={c}
                                type="button"
                                className={cn(
                                    "w-full aspect-square rounded-lg border border-transparent hover:scale-110 active:scale-95 transition-all ring-1 ring-white/5",
                                    value === c ? "border-white ring-2 ring-white/20" : ""
                                )}
                                style={{ backgroundColor: c }}
                                onClick={() => {
                                    onChange?.(c);
                                    setIsOpen(false);
                                }}
                            />
                        ))}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-neutral-800">
                        <Label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Custom Hex</Label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-mono text-sm">#</span>
                            <Input
                                value={value?.replace("#", "")}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/[^0-9A-Fa-f]/g, "")
                                    if (val.length <= 6) onChange?.(`#${val}`)
                                }}
                                className="pl-6 h-10 bg-neutral-950 border-neutral-800 rounded-xl font-mono text-sm uppercase"
                                placeholder="FFFFFF"
                            />
                        </div>
                    </div>
                </div>
            </Popover>
        )
    }
)
ColorPicker.displayName = "ColorPicker"

export { ColorPicker }
