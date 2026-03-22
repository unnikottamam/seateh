import Link from 'next/link'
import { ArrowLeft, Ticket } from 'lucide-react'

export default function NotFound() {
    return (
        <div className="min-h-screen bg-[#060606] text-white flex items-center justify-center px-4">
            <div className="text-center space-y-6 max-w-md">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mx-auto">
                    <Ticket size={28} className="text-emerald-400" />
                </div>
                <div className="space-y-2">
                    <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500">404</p>
                    <h1 className="text-3xl font-black tracking-tighter">Page not found</h1>
                    <p className="text-gray-500 text-sm leading-relaxed">
                        This event or page doesn&apos;t exist, or may have been removed.
                    </p>
                </div>
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors group"
                >
                    <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                    Back to home
                </Link>
            </div>
        </div>
    )
}
