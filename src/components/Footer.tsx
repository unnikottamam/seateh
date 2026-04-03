import React from 'react';
import Link from 'next/link';
import { Ticket, ArrowRight } from 'lucide-react';

const FacebookIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
    </svg>
);

const InstagramIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
);

const LinkedinIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
);

const YoutubeIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
);

export default function Footer() {
    return (
        <footer className="w-full border-t border-pub-divider/5 bg-pub-bg pt-16 pb-12 px-6">
            <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
                    {/* Brand Section */}
                    <div className="md:col-span-2">
                        <Link href="/" className="inline-block text-2xl font-black tracking-tight mb-6 hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <p className="text-pub-txt text-sm leading-relaxed max-w-sm mb-8">
                            SeatEh is a modern, seat-based ticketing platform designed for organizations who care about the attendee experience. From high-fidelity seating maps to secure checkouts, we build tools that work as hard as you do.
                        </p>
                        <div className="flex items-center gap-4">
                            <a href="#" className="w-9 h-9 rounded-xl bg-pub-divider/5 border border-pub-divider/10 flex items-center justify-center text-pub-txt hover:text-pub-hi hover:border-pub-divider/20 transition-all">
                                <FacebookIcon />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-pub-divider/5 border border-pub-divider/10 flex items-center justify-center text-pub-txt hover:text-pub-hi hover:border-pub-divider/20 transition-all">
                                <InstagramIcon />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-pub-divider/5 border border-pub-divider/10 flex items-center justify-center text-pub-txt hover:text-pub-hi hover:border-pub-divider/20 transition-all">
                                <LinkedinIcon />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-pub-divider/5 border border-pub-divider/10 flex items-center justify-center text-pub-txt hover:text-pub-hi hover:border-pub-divider/20 transition-all">
                                <YoutubeIcon />
                            </a>
                        </div>
                    </div>

                    {/* Platform Links */}
                    <div>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 mb-6 font-mono">Platform</h4>
                        <ul className="space-y-4">
                            <li><Link href="/events" className="text-sm text-pub-txt hover:text-pub-hi transition-colors">Browse Events</Link></li>
                            <li><Link href="/pricing" className="text-sm text-pub-txt hover:text-pub-hi transition-colors">Pricing</Link></li>
                            <li><Link href="/register" className="text-sm text-pub-txt hover:text-pub-hi transition-colors">Start for Free</Link></li>
                            <li><Link href="/login" className="text-sm text-pub-txt hover:text-pub-hi transition-colors">Sign In</Link></li>
                        </ul>
                    </div>

                    {/* Organization Links */}
                    <div>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 mb-6 font-mono">Organization</h4>
                        <ul className="space-y-4">
                            <li><Link href="/#faq" className="text-sm text-pub-txt hover:text-pub-hi transition-colors">Help Center</Link></li>
                            <li><Link href="/#how-it-works" className="text-sm text-pub-txt hover:text-pub-hi transition-colors">How It Works</Link></li>
                            <li className="pt-2">
                                <Link href="/register" className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-emerald-500/20 transition-all">
                                    Launch Your Event Page <ArrowRight size={12} />
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-8 border-t border-pub-divider/5 flex flex-col sm:row items-center justify-between gap-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-pub-dim">
                        © {new Date().getFullYear()} SeatEh Systems corp. <span className="mx-2 opacity-50">/</span> Smarter Ticketing for Live Events
                    </p>
                    <div className="flex items-center gap-6">
                        <a href="#" className="text-[10px] font-black uppercase tracking-widest text-pub-dim hover:text-pub-txt transition-colors">Privacy</a>
                        <a href="#" className="text-[10px] font-black uppercase tracking-widest text-pub-dim hover:text-pub-txt transition-colors">Terms</a>
                        <a href="#" className="text-[10px] font-black uppercase tracking-widest text-pub-dim hover:text-pub-txt transition-colors">Cookie Policy</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
