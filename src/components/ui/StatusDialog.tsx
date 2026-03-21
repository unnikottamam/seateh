"use client"

import * as React from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription
} from "./dialog"
import { Button } from "./button"
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export type StatusDialogType = "info" | "success" | "warning" | "error" | "confirm"

export interface StatusDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    type?: StatusDialogType
    title: string
    description?: string | React.ReactNode
    onConfirm?: () => void
    confirmLabel?: string
    cancelLabel?: string
    onCancelClick?: () => void
    inputValue?: string
    onInputChange?: (value: string) => void
    inputPlaceholder?: string
    showInput?: boolean
    hideCloseButton?: boolean
    action?: React.ReactNode
}

export function StatusDialog({
    open,
    onOpenChange,
    type = "info",
    title,
    description,
    onConfirm,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    onCancelClick,
    inputValue,
    onInputChange,
    inputPlaceholder,
    showInput = false,
    hideCloseButton = false,
    action = null
}: StatusDialogProps) {
    const Icons: Record<StatusDialogType, React.ReactNode> = {
        info: <Info className="h-6 w-6 text-emerald-400" />,
        success: <CheckCircle2 className="h-6 w-6 text-emerald-500" />,
        warning: <AlertTriangle className="h-6 w-6 text-amber-500" />,
        error: <XCircle className="h-6 w-6 text-red-500" />,
        confirm: <AlertTriangle className="h-6 w-6 text-emerald-400" />
    }

    const Colors: Record<StatusDialogType, string> = {
        info: "border-emerald-500/20 bg-emerald-500/5",
        success: "border-emerald-500/20 bg-emerald-500/5",
        warning: "border-amber-500/20 bg-amber-500/5",
        error: "border-red-500/20 bg-red-500/5",
        confirm: "border-emerald-500/20 bg-emerald-500/5"
    }

    const handleConfirm = () => {
        onConfirm?.()
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent onOpenChange={onOpenChange} hideCloseButton={hideCloseButton} className="sm:max-w-[420px] p-0 overflow-hidden border-neutral-800 bg-neutral-950">
                <div className={cn("p-6 flex items-start gap-4 border-b pr-12", Colors[type])}>
                    <div className="mt-1">{Icons[type]}</div>
                    <div className="space-y-1">
                        <DialogTitle className="text-xl font-bold tracking-tight text-white">{title}</DialogTitle>
                        {description && (
                            <DialogDescription className="text-neutral-400 text-sm leading-relaxed">
                                {description}
                            </DialogDescription>
                        )}
                    </div>
                </div>

                <div className="p-6 space-y-4">
                    {showInput && (
                        <input
                            autoFocus
                            className="w-full h-12 bg-neutral-900 border border-neutral-800 rounded-xl px-4 text-white focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                            placeholder={inputPlaceholder}
                            value={inputValue}
                            onChange={(e) => onInputChange?.(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
                        />
                    )}

                    <DialogFooter className="flex flex-col-reverse gap-3 mt-4">
                        {type === "confirm" || showInput ? (
                            <>
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        if (onCancelClick) onCancelClick();
                                        onOpenChange(false);
                                    }}
                                    className="min-h-[3rem] h-auto py-3 w-full px-4 rounded-xl hover:bg-neutral-900 border-neutral-800 border text-gray-400 hover:text-white transition-colors text-sm font-bold whitespace-normal break-words leading-tight"
                                >
                                    {cancelLabel}
                                </Button>
                                <Button
                                    onClick={handleConfirm}
                                    className={cn(
                                        "min-h-[3rem] h-auto py-3 w-full px-4 rounded-xl font-bold transition-all shadow-lg text-sm whitespace-normal break-words leading-tight",
                                        type === "error" ? "bg-red-600 hover:bg-red-700 shadow-red-600/20" :
                                            "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"
                                    )}
                                >
                                    {confirmLabel}
                                </Button>
                            </>
                        ) : (
                            <div className="flex flex-col w-full gap-2">
                                {action}
                                {!hideCloseButton && (
                                    <Button
                                        onClick={() => onOpenChange(false)}
                                        className="h-11 w-full rounded-xl bg-neutral-800 hover:bg-neutral-700 font-bold border-none"
                                    >
                                        Close
                                    </Button>
                                )}
                            </div>
                        )}
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    )
}
