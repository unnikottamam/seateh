"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

export interface DrawerProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    children: React.ReactNode
    side?: "left" | "right" | "top" | "bottom"
}

export function Drawer({ open, onOpenChange, children, side = "right" }: DrawerProps) {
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

    if (!mounted) return null

    const sideClasses = {
        left: "left-0 top-0 h-full w-full max-w-sm border-r slide-in-from-left",
        right: "right-0 top-0 h-full w-full max-w-sm border-l slide-in-from-right",
        top: "top-0 left-0 w-full h-auto border-b slide-in-from-top",
        bottom: "bottom-0 left-0 w-full h-auto border-t slide-in-from-bottom"
    }

    return createPortal(
        <div className={cn("fixed inset-0 z-[100] transition-all duration-300", open ? "visible" : "invisible")}>
            {/* Backdrop */}
            <div
                className={cn(
                    "fixed inset-0 bg-neutral-950/80 backdrop-blur-sm transition-opacity duration-300",
                    open ? "opacity-100" : "opacity-0"
                )}
                onClick={() => onOpenChange(false)}
            />
            {/* Content */}
            <div
                className={cn(
                    "fixed bg-neutral-900 shadow-2xl transition-transform duration-300 ease-in-out border-neutral-800",
                    sideClasses[side],
                    open ? "translate-x-0 translate-y-0" : (
                        side === "right" ? "translate-x-full" :
                        side === "left" ? "-translate-x-full" :
                        side === "top" ? "-translate-y-full" :
                        "translate-y-full"
                    )
                )}
            >
                <div className="flex h-full flex-col">
                    <div className="flex items-center justify-between p-4 border-b border-neutral-800">
                        <div className="flex-1" />
                        <button
                            onClick={() => onOpenChange(false)}
                            className="p-2 hover:bg-neutral-800 rounded-lg text-gray-400 transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {children}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    )
}
