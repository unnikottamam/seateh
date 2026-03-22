"use client"

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, CheckCircle2, AlertCircle, Eye, EyeOff, ArrowRight } from "lucide-react";
import Link from 'next/link';
import React from 'react';
import { authClient } from '@/lib/auth-client';

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams?.get("token");

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!token) {
            setError("Missing reset token. Please check your email link.");
        }
    }, [token]);

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const result = await authClient.resetPassword({
                newPassword: password,
                token: token!,
            });

            if (result.error) {
                setError(result.error.message || "Failed to reset password. The link may be expired.");
                return;
            }

            setSuccess(true);
            setTimeout(() => router.push("/login"), 3000);
        } catch {
            setError("An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="space-y-6 text-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="text-emerald-400" size={28} />
                </div>
                <div>
                    <h2 className="text-2xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">Password Reset!</h2>
                    <p className="text-gray-500 text-sm font-medium mt-2">Your password has been updated. Redirecting to login...</p>
                </div>
                <Button className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-emerald-500/20" asChild>
                    <Link href="/login">Go to Login Now</Link>
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={onSubmit} className="space-y-5 text-left">
            {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-lg flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    {error}
                </div>
            )}

            <div className="space-y-2">
                <Label htmlFor="password" className="text-xs font-black text-gray-400 uppercase tracking-widest">New Password</Label>
                <div className="relative">
                    <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl pr-12"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={!token || loading}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                        tabIndex={-1}
                    >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-xs font-black text-gray-400 uppercase tracking-widest">Confirm New Password</Label>
                <div className="relative">
                    <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl pr-12"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        disabled={!token || loading}
                    />
                    <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                        tabIndex={-1}
                    >
                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                </div>
            </div>

            <Button
                type="submit"
                disabled={!token || loading}
                className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-emerald-500/20 rounded-xl"
            >
                {loading
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <span className="flex items-center gap-2">Update Password <ArrowRight size={14} /></span>
                }
            </Button>
        </form>
    );
}

export default function ResetPasswordPage() {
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
                    <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 p-8 rounded-3xl shadow-2xl">
                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6">
                            <KeyRound size={26} className="text-emerald-400" />
                        </div>

                        <h1 className="text-3xl font-black tracking-tighter italic uppercase bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent mb-2">
                            Set New Password
                        </h1>
                        <p className="text-gray-500 text-sm font-medium mb-8">
                            Almost there! Choose a secure password for your account.
                        </p>

                        <Suspense fallback={
                            <div className="flex justify-center py-10">
                                <Loader2 className="animate-spin text-emerald-500" />
                            </div>
                        }>
                            <ResetPasswordForm />
                        </Suspense>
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
