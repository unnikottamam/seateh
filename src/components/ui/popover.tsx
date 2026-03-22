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
    /** Override minimum dropdown width in px (useful when trigger is narrower than content) */
    minWidth?: number
    /**
     * When false, renders the dropdown inline (position:absolute) instead of
     * portaling to body. Use this when the trigger is already inside a portal.
     */
    portal?: boolean
}

interface Position {
    top?: number
    bottom?: number
    left: number
    width: number
    above: boolean
}

export function Popover({ trigger, children, open, onOpenChange, matchWidth = false, minWidth, portal = true }: PopoverProps) {
    const triggerRef = React.useRef<HTMLDivElement>(null)
    const popoverRef = React.useRef<HTMLDivElement>(null)
    const [position, setPosition] = React.useState<Position | null>(null)
    const [above, setAbove] = React.useState(false)
    const [mounted, setMounted] = React.useState(false)

    React.useEffect(() => { setMounted(true) }, [])

    const calcPosition = React.useCallback(() => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const vh = window.innerHeight
        const vw = window.innerWidth
        const spaceBelow = vh - rect.bottom
        const spaceAbove = rect.top
        const isAbove = spaceBelow < 280 && spaceAbove > spaceBelow

        if (portal) {
            const left = Math.max(8, Math.min(rect.left, vw - rect.width - 8))
            setPosition(isAbove
                ? { bottom: vh - rect.top + 6, left, width: rect.width, above: true }
                : { top: rect.bottom + 6, left, width: rect.width, above: false }
            )
        } else {
            setAbove(isAbove)
        }
    }, [portal])

    React.useLayoutEffect(() => {
        if (open) calcPosition()
        else { setPosition(null); setAbove(false) }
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

        const handleScroll = () => { if (portal) calcPosition() }
        const handleResize = () => calcPosition()

        document.addEventListener('mousedown', handleClickOutside)
        window.addEventListener('scroll', handleScroll, true)
        window.addEventListener('resize', handleResize)

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            window.removeEventListener('scroll', handleScroll, true)
            window.removeEventListener('resize', handleResize)
        }
    }, [open, onOpenChange, calcPosition, portal])

    if (!mounted) return null

    const dropdownContent = (
        <div
            ref={popoverRef}
            style={{
                backgroundColor: '#262626',
                borderRadius: '1rem',
                padding: '1px',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)',
                border: '1px solid rgba(64,64,64,0.5)',
            }}
        >
            <div style={{ backgroundColor: '#171717', borderRadius: '15px', overflow: 'hidden', color: '#ffffff' }}>
                {children}
            </div>
        </div>
    )

    if (!portal) {
        return (
            <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
                <div ref={triggerRef} onClick={() => onOpenChange(!open)}>
                    {trigger}
                </div>
                {open && (
                    <div
                        style={{
                            position: 'absolute',
                            ...(above ? { bottom: 'calc(100% + 6px)' } : { top: 'calc(100% + 6px)' }),
                            left: 0,
                            ...(matchWidth ? { width: '100%' } : { minWidth: '100%' }),
                            zIndex: 50,
                        }}
                    >
                        {dropdownContent}
                    </div>
                )}
            </div>
        )
    }

    const portalStyle: React.CSSProperties = {
        position: 'fixed',
        left: position?.left ?? 0,
        zIndex: 9999,
        ...(matchWidth
            ? { width: position?.width ?? 'auto' }
            : { minWidth: minWidth ?? position?.width ?? 'auto' }),
        ...(position?.above ? { bottom: position.bottom } : { top: position?.top ?? 0 }),
    }

    return (
        <div className="relative inline-block w-full">
            <div ref={triggerRef} onClick={() => onOpenChange(!open)}>
                {trigger}
            </div>
            {open && position && createPortal(
                <div ref={popoverRef} style={portalStyle}>
                    {dropdownContent}
                </div>,
                document.body
            )}
        </div>
    )
}
