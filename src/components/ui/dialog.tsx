"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export interface DialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    children: React.ReactNode
}

// Stable no-op subscribe for useSyncExternalStore client-detection.
// This avoids the setState-in-effect pattern that causes "Maximum update depth exceeded"
// when multiple Dialogs mount/unmount in the same React flush (e.g. on lock TTL expiry).
const emptySubscribe = () => () => {}

const Dialog: React.FC<DialogProps> = ({ open, onOpenChange, children }) => {
    const isClient = React.useSyncExternalStore(emptySubscribe, () => true, () => false)

    React.useEffect(() => {
        if (!open) return
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false) }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
    }, [open, onOpenChange])

    if (!open || !isClient) return null

    return createPortal(
        // Full-screen scrollable overlay — body is never locked.
        // The overlay IS the scroll container, styled with the thin emerald scrollbar.
        <div className="fixed inset-0 z-[200] overflow-y-auto scrollbar-thin">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-neutral-950/85 backdrop-blur-xl animate-in fade-in duration-200"
                onClick={() => onOpenChange(false)}
            />
            {/* Content grows to natural height; overlay scrolls when needed */}
            <div className="relative flex min-h-full items-center justify-center p-4 py-10">
                {children}
            </div>
        </div>,
        document.body
    )
}

export interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
    onOpenChange?: (open: boolean) => void
    hideCloseButton?: boolean
}

const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(
    ({ className, children, onOpenChange, hideCloseButton, ...props }, ref) => (
        <div
            ref={ref}
            onClick={(e) => e.stopPropagation()}
            className={cn(
                "relative w-full max-w-lg rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 shadow-2xl duration-200 animate-in fade-in zoom-in-95 slide-in-from-bottom-4",
                className
            )}
            {...props}
        >
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 rounded-t-2xl shadow-[0_4px_20px_rgba(16,185,129,0.25)]" />
            {children}
            {!hideCloseButton && (
                <Button
                    variant="ghost"
                    className="absolute right-4 top-4 h-8 px-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white border border-neutral-700/50 shadow-md backdrop-blur-md transition-all active:scale-95 flex items-center justify-center z-10"
                    onClick={() => onOpenChange?.(false)}
                >
                    <X size={14} className="mr-1.5" />
                    CLOSE
                </Button>
            )}
        </div>
    )
)
DialogContent.displayName = "DialogContent"

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left pr-14", className)} {...props} />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)} {...props} />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
    ({ className, ...props }, ref) => (
        <h2 ref={ref} className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
    )
)
DialogTitle.displayName = "DialogTitle"

const DialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
    ({ className, ...props }, ref) => (
        <p ref={ref} className={cn("text-sm text-neutral-400", className)} {...props} />
    )
)
DialogDescription.displayName = "DialogDescription"

export {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
}
