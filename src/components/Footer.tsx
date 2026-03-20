import React from 'react';
import Link from 'next/link';
import { Ticket, ArrowRight, Twitter, Github, Linkedin } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="w-full border-t border-white/5 bg-[#060606] pt-16 pb-12 px-6">
            <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
                    {/* Brand Section */}
                    <div className="md:col-span-2">
                        <Link href="/" className="inline-block text-2xl font-black tracking-tight mb-6 hover:opacity-80 transition-opacity">
                            Seat<span className="text-emerald-400">Eh</span>
                        </Link>
                        <p className="text-gray-400 text-sm leading-relaxed max-w-sm mb-8">
                            SeatEh is a modern, seat-based ticketing platform designed for organizations who care about the attendee experience. From high-fidelity seating maps to secure checkouts, we build tools that work as hard as you do.
                        </p>
                        <div className="flex items-center gap-4">
                            <a href="#" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all">
                                <Twitter size={16} />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all">
                                <Linkedin size={16} />
                            </a>
                            <a href="#" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all">
                                <Github size={16} />
                            </a>
                        </div>
                    </div>

                    {/* Platform Links */}
                    <div>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 mb-6 font-mono">Platform</h4>
                        <ul className="space-y-4">
                            <li><Link href="/events" className="text-sm text-gray-400 hover:text-white transition-colors">Browse Events</Link></li>
                            <li><Link href="/register" className="text-sm text-gray-400 hover:text-white transition-colors">Start for free</Link></li>
                            <li><Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors">Sign In</Link></li>
                            <li><Link href="/admin" className="text-sm text-gray-400 hover:text-white transition-colors">Admin Portal</Link></li>
                        </ul>
                    </div>

                    {/* Support Links */}
                    <div>
                        <h4 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 mb-6 font-mono">Organization</h4>
                        <ul className="space-y-4">
                            <li><Link href="/#faq" className="text-sm text-gray-400 hover:text-white transition-colors">Help Center</Link></li>
                            <li><Link href="/register" className="text-sm text-gray-400 hover:text-white transition-colors">Get your page</Link></li>
                            <li><a href="mailto:support@seateh.com" className="text-sm text-gray-400 hover:text-white transition-colors">Email Support</a></li>
                            <li className="pt-2">
                                <Link href="/register" className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-emerald-500/20 transition-all">
                                    Join SeatEh <ArrowRight size={12} />
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-8 border-t border-white/5 flex flex-col sm:row items-center justify-between gap-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600">
                        © {new Date().getFullYear()} SeatEh Systems corp. <span className="mx-2 opacity-50">/</span> Smarter Ticketing for Live Events
                    </p>
                    <div className="flex items-center gap-6">
                        <a href="#" className="text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-gray-400 transition-colors">Privacy</a>
                        <a href="#" className="text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-gray-400 transition-colors">Terms</a>
                        <a href="#" className="text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-gray-400 transition-colors">Cookie Policy</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
