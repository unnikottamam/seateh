"use client"

import * as React from "react"
import { createPortal } from "react-dom"

export interface PopoverProps {
    trigger: React.ReactNode
    children: React.ReactNode
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Make the popover the same width as the trigger (for selects) */
    matchWidth?: boolean
}

interface Position {
    top?: number
    bottom?: number
    left: number
    width: number
    above: boolean
}

export function Popover({ trigger, children, open, onOpenChange, matchWidth = false }: PopoverProps) {
    const triggerRef = React.useRef<HTMLDivElement>(null)
    const popoverRef = React.useRef<HTMLDivElement>(null)
    const [position, setPosition] = React.useState<Position | null>(null)
    const [mounted, setMounted] = React.useState(false)

    React.useEffect(() => { setMounted(true) }, [])

    const calcPosition = React.useCallback(() => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const vh = window.innerHeight
        const vw = window.innerWidth
        const spaceBelow = vh - rect.bottom
        const spaceAbove = rect.top
        // Flip up when less than 280px below and more room above
        const above = spaceBelow < 280 && spaceAbove > spaceBelow

        // Keep left edge within viewport with 8px margin
        const left = Math.max(8, Math.min(rect.left, vw - rect.width - 8))

        setPosition(above
            ? { bottom: vh - rect.top + 6, left, width: rect.width, above: true }
            : { top: rect.bottom + 6, left, width: rect.width, above: false }
        )
    }, [])

    // Recalculate when open state changes
    React.useLayoutEffect(() => {
        if (open) calcPosition()
        else setPosition(null)
    }, [open, calcPosition])

    React.useEffect(() => {
        if (!open) return

        const handleClickOutside = (e: MouseEvent) => {
            if (
                popoverRef.current?.contains(e.target as Node) ||
                triggerRef.current?.contains(e.target as Node)
            ) return
            onOpenChange(false)
        }

        // Reposition on any scroll (capture catches scroll inside the dialog overlay too)
        const handleScroll = () => calcPosition()
        const handleResize = () => calcPosition()

        document.addEventListener('mousedown', handleClickOutside)
        window.addEventListener('scroll', handleScroll, true)
        window.addEventListener('resize', handleResize)

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            window.removeEventListener('scroll', handleScroll, true)
            window.removeEventListener('resize', handleResize)
        }
    }, [open, onOpenChange, calcPosition])

    if (!mounted) return null

    const popoverStyle: React.CSSProperties = {
        position: 'fixed',
        left: position?.left ?? 0,
        zIndex: 9999,
        ...(matchWidth
            ? { width: position?.width ?? 'auto' }
            : { minWidth: position?.width ?? 'auto' }
        ),
        ...(position?.above
            ? { bottom: position.bottom }
            : { top: position?.top ?? 0 }
        ),
    }

    return (
        <div className="relative inline-block w-full">
            <div ref={triggerRef} onClick={() => onOpenChange(!open)}>
                {trigger}
            </div>
            {open && position && createPortal(
                <div
                    ref={popoverRef}
                    style={{ ...popoverStyle, backgroundColor: '#262626', borderRadius: '1rem', padding: '1px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)', border: '1px solid rgba(64,64,64,0.5)' }}
                >
                    <div style={{ backgroundColor: '#171717', borderRadius: '15px', overflow: 'hidden', color: '#ffffff' }}>
                        {children}
                    </div>
                </div>,
                document.body
            )}
        </div>
    )
}
