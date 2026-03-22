"use client"

import Link from 'next/link'
import { ArrowLeft, AlertCircle } from 'lucide-react'

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="min-h-screen bg-[#060606] text-white flex items-center justify-center px-4">
            <div className="text-center space-y-6 max-w-md">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 mx-auto">
                    <AlertCircle size={28} className="text-red-400" />
                </div>
                <div className="space-y-2">
                    <p className="text-xs font-black uppercase tracking-[0.3em] text-red-500">Error</p>
                    <h1 className="text-3xl font-black tracking-tighter">Something went wrong</h1>
                    <p className="text-gray-500 text-sm leading-relaxed">
                        An unexpected error occurred. Please try again or go back home.
                    </p>
                </div>
                <div className="flex items-center justify-center gap-4">
                    <button
                        onClick={reset}
                        className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                        Try again
                    </button>
                    <span className="text-gray-700">·</span>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors group"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                        Back to home
                    </Link>
                </div>
            </div>
        </div>
    )
}
