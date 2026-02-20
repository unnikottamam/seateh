"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const DropdownMenu = ({ trigger, children }) => {
    const [open, setOpen] = React.useState(false)
    const containerRef = React.useRef(null)

    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    return (
        <div className="relative" ref={containerRef}>
            <div onClick={() => setOpen(!open)} className="cursor-pointer">
                {trigger}
            </div>
            {open && (
                <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-md border border-neutral-800 bg-neutral-900 p-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50 animate-in fade-in zoom-in-95 duration-100">
                    {children}
                </div>
            )}
        </div>
    )
}

const DropdownMenuItem = ({ className, children, onClick, ...props }) => (
    <button
        className={cn(
            "relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-neutral-800 hover:text-white focus:bg-neutral-800 focus:text-white data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
            className
        )}
        onClick={onClick}
        {...props}
    >
        {children}
    </button>
)

const DropdownMenuSeparator = () => (
    <div className="-mx-1 my-1 h-px bg-neutral-800" />
)

const DropdownMenuLabel = ({ className, ...props }) => (
    <div className={cn("px-2 py-1.5 text-xs font-semibold text-gray-500", className)} {...props} />
)

export {
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuLabel,
}
