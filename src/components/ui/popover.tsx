"use client"

import * as React from "react"
import { createPortal } from "react-dom"

export interface PopoverProps {
    trigger: React.ReactNode
    children: React.ReactNode
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function Popover({ trigger, children, open, onOpenChange }: PopoverProps) {
    const triggerRef = React.useRef<HTMLDivElement>(null)
    const popoverRef = React.useRef<HTMLDivElement>(null)
    const [coords, setCoords] = React.useState<{ top: number; left: number } | null>(null)
    const [mounted, setMounted] = React.useState(false)

    React.useLayoutEffect(() => {
        setMounted(true)
        if (open && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect()
            setCoords({
                top: rect.bottom + window.scrollY,
                left: rect.left + window.scrollX
            })
        } else {
            setCoords(null)
        }
    }, [open])

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node) &&
                triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
                onOpenChange(false)
            }
        }
        if (open) {
            document.addEventListener("mousedown", handleClickOutside)
            const handleScrollResize = () => onOpenChange(false)
            window.addEventListener("scroll", handleScrollResize)
            window.addEventListener("resize", handleScrollResize)
            
            return () => {
                document.removeEventListener("mousedown", handleClickOutside)
                window.removeEventListener("scroll", handleScrollResize)
                window.removeEventListener("resize", handleScrollResize)
            }
        }
    }, [open, onOpenChange])

    if (!mounted) return null

    return (
        <div className="relative inline-block w-full">
            <div ref={triggerRef} onClick={() => onOpenChange(!open)}>
                {trigger}
            </div>
            {open && coords && createPortal(
                <div
                    ref={popoverRef}
                    style={{
                        position: 'absolute',
                        top: coords.top,
                        left: coords.left,
                        zIndex: 300
                    }}
                    className="mt-2 p-px bg-neutral-800 rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200 min-w-max border border-neutral-700/50"
                >
                    <div className="bg-neutral-900 rounded-[15px] overflow-hidden">
                        {children}
                    </div>
                </div>,
                document.body
            )}
        </div>
    )
}
