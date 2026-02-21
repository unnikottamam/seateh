"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const Drawer = ({ open, onOpenChange, children }) => {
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
        <div className="fixed inset-0 z-[200] flex items-end justify-center overflow-hidden">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-neutral-950/90 backdrop-blur-xl transition-all duration-500 animate-in fade-in"
            />
            {/* Content */}
            <div
                className={cn(
                    "z-[201] relative w-full max-w-2xl bg-neutral-900 border-t border-neutral-800 rounded-t-[2.5rem] shadow-[0_-20px_50px_rgba(0,0,0,0.5)] duration-500 animate-in slide-in-from-bottom-full",
                    "flex flex-col max-h-[85vh]"
                )}
            >
                {/* Pull Handle */}
                <div className="mx-auto w-12 h-1.5 bg-neutral-800 rounded-full my-4 shrink-0" />

                <Button
                    variant="ghost"
                    className="absolute right-4 top-4 h-8 px-3 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white border border-neutral-700/50 shadow-md backdrop-blur-md transition-all active:scale-95 flex items-center justify-center z-[202]"
                    onClick={() => onOpenChange(false)}
                >
                    <X size={14} className="mr-1.5" />
                    CLOSE
                </Button>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {children}
                </div>
            </div>
        </div>,
        document.body
    )
}

export { Drawer }
