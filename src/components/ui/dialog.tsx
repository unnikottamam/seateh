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

const Dialog: React.FC<DialogProps> = ({ open, onOpenChange, children }) => {
    const [mounted, setMounted] = React.useState(false)

    React.useEffect(() => {
        setMounted(true)
        if (open) {
            document.body.style.overflow = "hidden"
        }
        return () => {
            document.body.style.overflow = "unset"
        }
    }, [open])

    if (!open || !mounted) return null

    return createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-neutral-950/90 backdrop-blur-xl transition-all duration-300 animate-in fade-in"
                onClick={() => onOpenChange(false)}
            />
            {/* Content Portal */}
            <div className="z-[201] relative w-full flex justify-center items-center pointer-events-none">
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
            className={cn(
                "relative pointer-events-auto grid w-full max-w-lg gap-6 border border-neutral-800 bg-neutral-900 p-8 shadow-2xl duration-200 animate-in fade-in zoom-in-95 slide-in-from-bottom-4 sm:rounded-2xl",
                className
            )}
            {...props}
        >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-t-2xl shadow-[0_4px_20px_rgba(16,185,129,0.3)]"></div>
            {children}
            {!hideCloseButton && (
                <Button
                    variant="ghost"
                    className="absolute right-4 top-4 h-8 px-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white border border-neutral-700/50 shadow-md backdrop-blur-md transition-all active:scale-95 flex items-center justify-center z-[202]"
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
    <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)} {...props} />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)} {...props} />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
    ({ className, ...props }, ref) => (
        <h2
            ref={ref}
            className={cn("text-lg font-semibold leading-none tracking-tight", className)}
            {...props}
        />
    )
)
DialogTitle.displayName = "DialogTitle"

const DialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
    ({ className, ...props }, ref) => (
        <p
            ref={ref}
            className={cn("text-sm text-neutral-400", className)}
            {...props}
        />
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
