"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';

const ease = [0.22, 1, 0.36, 1] as const;

const navLinks = [
    { href: '/events', label: 'Browse Events' },
    { href: '/pricing', label: 'Pricing' },
];

export default function PublicHeader() {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <motion.header
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease }}
            className="sticky top-0 z-50 border-b border-pub-divider/5 bg-pub-bg/85 backdrop-blur-xl"
        >
            <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">

                {/* Logo */}
                <Link
                    href="/"
                    className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity shrink-0"
                >
                    Seat<span className="text-emerald-400">Eh</span>
                </Link>

                {/* Desktop nav */}
                <nav className="hidden sm:flex items-center gap-1" aria-label="Main navigation">
                    {navLinks.map(({ href, label }) => {
                        const active = pathname === href || pathname.startsWith(href + '/');
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                                    active
                                        ? 'text-pub-hi bg-pub-panel/60'
                                        : 'text-pub-sub hover:text-pub-hi hover:bg-pub-panel/40'
                                }`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Desktop CTAs */}
                <div className="hidden sm:flex items-center gap-2 shrink-0">
                    <Link
                        href="/login"
                        className={`text-sm px-3.5 py-2 rounded-lg font-bold transition-colors ${
                            pathname === '/login'
                                ? 'text-pub-hi bg-pub-panel/60'
                                : 'text-pub-sub hover:text-pub-hi hover:bg-pub-panel/40'
                        }`}
                    >
                        Sign In
                    </Link>
                    <Link
                        href="/register"
                        className="flex items-center gap-1.5 text-sm font-black px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl transition-colors"
                    >
                        Get Started <ArrowRight size={13} />
                    </Link>
                </div>

                {/* Mobile: Get Started + menu button */}
                <div className="sm:hidden flex items-center gap-2 shrink-0">
                    <Link
                        href="/register"
                        className="flex items-center gap-1 text-xs font-black px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-lg transition-colors"
                    >
                        Get Started <ArrowRight size={11} />
                    </Link>
                    <button
                        className="p-2 rounded-lg text-pub-sub hover:text-pub-hi hover:bg-pub-panel/40 transition-colors"
                        onClick={() => setMobileOpen(v => !v)}
                        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                    >
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            {/* Mobile dropdown */}
            {mobileOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease }}
                    className="sm:hidden border-t border-pub-edge bg-pub-bg/95 backdrop-blur-xl px-6 py-4 space-y-1"
                >
                    {navLinks.map(({ href, label }) => {
                        const active = pathname === href || pathname.startsWith(href + '/');
                        return (
                            <Link
                                key={href}
                                href={href}
                                onClick={() => setMobileOpen(false)}
                                className={`block px-3 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                                    active
                                        ? 'text-pub-hi bg-pub-panel/60'
                                        : 'text-pub-sub hover:text-pub-hi hover:bg-pub-panel/40'
                                }`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                    <div className="pt-2 border-t border-pub-edge mt-2">
                        <Link
                            href="/login"
                            onClick={() => setMobileOpen(false)}
                            className="block px-3 py-2.5 rounded-lg text-sm font-bold text-pub-sub hover:text-pub-hi hover:bg-pub-panel/40 transition-colors"
                        >
                            Sign In
                        </Link>
                    </div>
                </motion.div>
            )}
        </motion.header>
    );
}
