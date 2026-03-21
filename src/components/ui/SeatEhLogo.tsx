import { Ticket } from 'lucide-react'
import Link from 'next/link'

interface SeatEhLogoProps {
    href?: string
    className?: string
}

export function SeatEhLogo({ href = '/', className = '' }: SeatEhLogoProps) {
    const content = (
        <div className={`flex items-center gap-2.5 ${className}`}>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <Ticket size={17} className="text-emerald-400" />
            </div>
            <span className="text-xl font-black tracking-tight text-white">
                Seat<span className="text-emerald-400">Eh</span>
            </span>
        </div>
    )

    if (href) {
        return (
            <Link href={href} className="hover:opacity-80 transition-opacity">
                {content}
            </Link>
        )
    }

    return content
}
