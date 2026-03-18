"use client"

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, CheckCircle2, AlertCircle } from "lucide-react";
import Link from 'next/link';
import React from 'react';

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams?.get("token");
    
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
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
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password })
            });

            if (res.ok) {
                setSuccess(true);
                setTimeout(() => {
                    router.push("/login");
                }, 3000);
            } else {
                const data = await res.json();
                setError(data.error || "Failed to reset password. The link may be expired.");
            }
        } catch (err) {
            setError("An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="space-y-6 text-center">
                <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="text-emerald-500" size={40} />
                </div>
                <h2 className="text-2xl font-bold italic">Password Reset!</h2>
                <p className="text-gray-400">Your password has been successfully updated. Redirecting you to login...</p>
                <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-6 rounded-2xl font-bold" asChild>
                    <Link href="/login">Go to Login Now</Link>
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={onSubmit} className="space-y-6 text-left">
            {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-2xl flex items-center gap-3">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            <div className="space-y-2">
                <Label htmlFor="password" className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">New Password</Label>
                <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="bg-neutral-950 border-neutral-800 rounded-xl h-12 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={!token || loading}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Confirm New Password</Label>
                <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    className="bg-neutral-950 border-neutral-800 rounded-xl h-12 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={!token || loading}
                />
            </div>

            <Button 
                type="submit" 
                disabled={!token || loading}
                className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white py-6 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98]"
            >
                {loading && <Loader2 className="animate-spin mr-2" />}
                Update Password
            </Button>
        </form>
    );
}

export default function ResetPasswordPage() {
    return (
        <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden text-center">
            {/* Background Accents */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-600/10 blur-[120px] rounded-full"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full"></div>
            </div>

            <div className="w-full max-w-md relative z-10">
                <div className="bg-neutral-900/50 backdrop-blur-xl border border-neutral-800 p-8 rounded-3xl shadow-2xl">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/20 mx-auto">
                        <KeyRound className="text-white" size={32} />
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight mb-2 italic">Set New Password</h1>
                    <p className="text-gray-400 text-sm mb-8">
                        Almost there! Choose a secure password for your account.
                    </p>

                    <Suspense fallback={<div className="text-center py-10"><Loader2 className="animate-spin mx-auto text-emerald-500" /></div>}>
                        <ResetPasswordForm />
                    </Suspense>
                </div>
            </div>
        </div>
    );
}
