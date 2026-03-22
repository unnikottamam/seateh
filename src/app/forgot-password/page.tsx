"use client"

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, MailCheck, CheckCircle2, ArrowRight } from "lucide-react";
import Link from 'next/link';
import React from 'react';
import { authClient } from '@/lib/auth-client';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            await authClient.requestPasswordReset({
                email,
                redirectTo: `${window.location.origin}/reset-password`,
            });
            setSuccess(true);
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#060606] text-white overflow-x-hidden flex flex-col">
            {/* Nav */}
            <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#060606]/80 backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                        Seat<span className="text-emerald-400">Eh</span>
                    </Link>
                    <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2">
                        Sign In
                    </Link>
                </div>
            </nav>

            <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.1),transparent)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:60px_60px]" />

                <div className="w-full max-w-md relative z-10">
                    <Link
                        href="/login"
                        className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors mb-8 group w-fit"
                    >
                        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                        <span className="text-sm font-medium">Back to Login</span>
                    </Link>

                    <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 p-8 rounded-3xl shadow-2xl">
                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6">
                            <MailCheck size={26} className="text-emerald-400" />
                        </div>

                        <h1 className="text-3xl font-black tracking-tighter italic uppercase bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent mb-2">
                            Forgot Password?
                        </h1>
                        <p className="text-gray-500 text-sm font-medium mb-8">
                            Enter your email and we&apos;ll send you a link to reset your password.
                        </p>

                        {success ? (
                            <div className="space-y-6">
                                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3">
                                    <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={18} />
                                    <div className="text-emerald-400 text-sm">
                                        <p className="font-bold mb-1">Check your inbox</p>
                                        <p className="opacity-80 font-medium">If an account exists for <span className="font-black">{email}</span>, a reset link is on its way.</p>
                                    </div>
                                </div>
                                <Button className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-emerald-500/20" asChild>
                                    <Link href="/login">Return to Login</Link>
                                </Button>
                            </div>
                        ) : (
                            <form onSubmit={onSubmit} className="space-y-6">
                                {error && (
                                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-lg">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-xs font-black text-gray-400 uppercase tracking-widest">Email Address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="name@example.com"
                                        className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-emerald-500/20 rounded-xl"
                                >
                                    {loading
                                        ? <Loader2 className="w-4 h-4 animate-spin" />
                                        : <span className="flex items-center gap-2">Send Reset Link <ArrowRight size={14} /></span>
                                    }
                                </Button>
                            </form>
                        )}
                    </div>
                </div>
            </div>

            <footer className="border-t border-white/5 py-12 px-6">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
                        Seat<span className="text-emerald-400">Eh</span>
                    </Link>
                    <p className="text-xs text-gray-600 uppercase tracking-widest">© {new Date().getFullYear()} SeatEh · Smarter Ticketing for Live Events</p>
                    <Link href="/admin" className="text-xs text-gray-600 hover:text-gray-400 transition-colors">Admin Dashboard</Link>
                </div>
            </footer>
        </div>
    );
}
