"use client"

import * as React from "react"
import { ChevronDown, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { Popover } from "@/components/ui/popover"

export interface SelectOption {
    label: string
    value: string
    isGroup?: boolean
}

export interface SelectProps {
    value: string
    onValueChange: (value: string) => void
    placeholder?: string
    options: SelectOption[]
    className?: string
    disabled?: boolean
    portal?: boolean
    /** Minimum width of the dropdown popup in px (useful when trigger is narrower than desired list width) */
    dropdownMinWidth?: number
}

const Select: React.FC<SelectProps> = ({
    value,
    onValueChange,
    placeholder,
    options,
    className,
    disabled,
    portal = true,
    dropdownMinWidth,
}) => {
    const [open, setOpen] = React.useState(false)
    const selectedOption = options.find(opt => opt.value === value)

    const trigger = (
        <button
            type="button"
            style={{ color: value ? '#ffffff' : '#6b7280' }}
            className={cn(
                "flex h-10 w-full items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2 text-sm transition-all hover:border-neutral-700 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-50",
                className
            )}
            disabled={disabled}
        >
            <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
            <ChevronDown
                className="h-4 w-4 opacity-50 shrink-0 ml-2"
                style={{ transform: open ? 'rotate(180deg)' : 'none' }}
            />
        </button>
    )

    return (
        <div className="relative w-full">
            <Popover trigger={trigger} open={open} onOpenChange={setOpen} matchWidth portal={portal} minWidth={dropdownMinWidth}>
                <div
                    onMouseDown={(e) => e.stopPropagation()}
                    style={{ backgroundColor: '#171717', color: '#ffffff' }}
                    className="w-full max-h-60 overflow-y-auto overflow-x-hidden p-1 rounded-xl"
                >
                    {options.map((opt) => {
                        if (opt.isGroup) {
                            return (
                                <div
                                    key={opt.value}
                                    style={{
                                        padding: '0.375rem 1rem 0.125rem',
                                        fontSize: '0.625rem',
                                        fontWeight: 900,
                                        color: '#6b7280',
                                        textTransform: 'uppercase' as const,
                                        letterSpacing: '0.15em',
                                        userSelect: 'none' as const,
                                        borderTop: '1px solid rgba(255,255,255,0.05)',
                                        marginTop: '0.25rem',
                                    }}
                                >
                                    {opt.label}
                                </div>
                            )
                        }
                        const isSelected = value === opt.value
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                style={{
                                    color: isSelected ? '#34d399' : '#e5e7eb',
                                    backgroundColor: isSelected ? 'rgba(16,185,129,0.12)' : 'transparent',
                                    display: 'flex',
                                    width: '100%',
                                    alignItems: 'center',
                                    textAlign: 'left',
                                    fontSize: '0.875rem',
                                    fontWeight: isSelected ? 700 : 400,
                                    padding: '0.5rem 1rem 0.5rem 2rem',
                                    borderRadius: '0.5rem',
                                    position: 'relative',
                                    cursor: 'pointer',
                                    border: 'none',
                                    outline: 'none',
                                }}
                                onMouseEnter={e => {
                                    if (!isSelected) {
                                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(255,255,255,0.07)'
                                        ;(e.currentTarget as HTMLButtonElement).style.color = '#ffffff'
                                    }
                                }}
                                onMouseLeave={e => {
                                    if (!isSelected) {
                                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'
                                        ;(e.currentTarget as HTMLButtonElement).style.color = '#e5e7eb'
                                    }
                                }}
                                onClick={() => {
                                    onValueChange(opt.value)
                                    setOpen(false)
                                }}
                            >
                                <span style={{ position: 'absolute', left: '0.5rem', width: '1rem', display: 'flex', justifyContent: 'center' }}>
                                    {isSelected && <Check size={14} />}
                                </span>
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {opt.label}
                                </span>
                            </button>
                        )
                    })}
                </div>
            </Popover>
        </div>
    )
}

export { Select }
