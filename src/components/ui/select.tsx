"use client"

import * as React from "react"
import { ChevronDown, Check, Search } from "lucide-react"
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
    /** Show a search input inside the dropdown to filter options */
    searchable?: boolean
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
    searchable,
}) => {
    const [open, setOpen] = React.useState(false)
    const [search, setSearch] = React.useState("")
    const searchRef = React.useRef<HTMLInputElement>(null)

    const selectedOption = options.find(opt => opt.value === value)

    // Reset search when closed
    React.useEffect(() => {
        if (!open) setSearch("")
        else if (searchable) setTimeout(() => searchRef.current?.focus(), 50)
    }, [open, searchable])

    // Filter options when searching; suppress group headers with no visible children
    const visibleOptions = React.useMemo(() => {
        if (!searchable || !search.trim()) return options
        const q = search.toLowerCase()
        const result: SelectOption[] = []
        let pendingGroup: SelectOption | null = null
        for (const opt of options) {
            if (opt.isGroup) {
                pendingGroup = opt
            } else if (opt.label.toLowerCase().includes(q)) {
                if (pendingGroup) { result.push(pendingGroup); pendingGroup = null }
                result.push(opt)
            }
        }
        return result
    }, [options, search, searchable])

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
                    className="w-full rounded-xl overflow-hidden"
                >
                    {searchable && (
                        <div className="p-2 border-b border-white/5">
                            <div className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900 rounded-lg border border-neutral-800 focus-within:border-emerald-500/40 transition-colors">
                                <Search size={13} className="text-gray-500 shrink-0" />
                                <input
                                    ref={searchRef}
                                    type="text"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    placeholder="Search…"
                                    className="flex-1 bg-transparent text-sm text-gray-200 placeholder:text-gray-600 outline-none min-w-0"
                                />
                            </div>
                        </div>
                    )}
                    <div className="max-h-56 overflow-y-auto overflow-x-hidden p-1">
                        {visibleOptions.length === 0 && (
                            <p className="text-center text-xs text-gray-600 py-4">No results</p>
                        )}
                        {visibleOptions.map((opt) => {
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
                </div>
            </Popover>
        </div>
    )
}

export { Select }
