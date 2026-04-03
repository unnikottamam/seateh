"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight, MailCheck, BadgeCheck } from "lucide-react";

const formSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
    otp: z.string().optional(),
});

type LoginFormValues = z.infer<typeof formSchema>;

export default function LoginClient() {
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();
    const searchParams = useSearchParams();
    const [error, setError] = useState("");
    const [showOTP, setShowOTP] = useState(false);

    const registered = searchParams?.get("registered");
    const verified = searchParams?.get("verified");
    const callbackUrl = searchParams?.get("callbackUrl");

    useEffect(() => {
        if (!isPending && session?.user) {
            const role = (session.user as any).role;
            if (role === "ADMIN" || role === "SUPER_ADMIN") {
                router.push(callbackUrl || "/admin");
            } else {
                router.push(callbackUrl || "/admin/events");
            }
        }
    }, [isPending, session, router, callbackUrl]);

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
        resolver: zodResolver(formSchema),
    });

    const onSubmit = async (data: LoginFormValues) => {
        setError("");
        try {
            if (showOTP && data.otp) {
                const result = await authClient.twoFactor.verifyOtp({ code: data.otp });
                if (result.error) {
                    setError("Invalid or expired verification code. Please try again.");
                    return;
                }
                const role = (result.data?.user as any)?.role;
                router.push((role === "ADMIN" || role === "SUPER_ADMIN") ? "/admin" : "/admin/events");
                return;
            }

            const result = await authClient.signIn.email({
                email: data.email,
                password: data.password,
            });

            if (result.error) {
                setError("Invalid email or password. Please check your credentials.");
                return;
            }

            if ((result.data as any)?.twoFactorRedirect) {
                await authClient.twoFactor.sendOtp();
                setShowOTP(true);
                return;
            }

            const role = (result.data?.user as any)?.role;
            router.push((role === "ADMIN" || role === "SUPER_ADMIN") ? "/admin" : "/admin/events");
        } catch {
            setError("An error occurred. Please try again.");
        }
    };

    if (isPending) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 backdrop-blur-sm p-8">
            {/* Status banners */}
            {registered && !showOTP && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl mb-6 text-xs font-bold flex items-center gap-3">
                    <div className="shrink-0 w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                        <MailCheck size={16} className="text-emerald-400" />
                    </div>
                    <span>Account created! Check your email to verify before signing in.</span>
                </div>
            )}
            {verified && !showOTP && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl mb-6 text-xs font-bold flex items-center gap-3">
                    <div className="shrink-0 w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                        <BadgeCheck size={16} className="text-emerald-400" />
                    </div>
                    <span>Email verified! You can now sign in to your dashboard.</span>
                </div>
            )}

            {/* Form header */}
            <div className="mb-7">
                <h2 className="text-2xl font-black text-white tracking-tight leading-none mb-1">
                    {showOTP ? "Two-factor verification" : "Sign in to your account"}
                </h2>
                <p className="text-xs text-gray-500">
                    {showOTP
                        ? "Enter the 6-digit code sent to your email"
                        : "Access your SeatEh organization dashboard"}
                </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className={showOTP ? "hidden" : "space-y-5"}>
                    <div className="space-y-1.5">
                        <Label htmlFor="email" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Email Address
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="hello@yourorg.ca"
                            className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                            {...register("email")}
                        />
                        {errors.email && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.email.message}</p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                Password
                            </Label>
                            <Link
                                href="/forgot-password"
                                className="text-[10px] text-emerald-500 hover:text-emerald-400 font-bold uppercase tracking-widest transition-colors"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <Input
                            id="password"
                            type="password"
                            className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                            {...register("password")}
                        />
                        {errors.password && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.password.message}</p>
                        )}
                    </div>
                </div>

                {showOTP && (
                    <div className="space-y-1.5">
                        <Label htmlFor="otp" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Verification Code
                        </Label>
                        <Input
                            id="otp"
                            type="text"
                            placeholder="123456"
                            maxLength={6}
                            className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-black tracking-[0.5em] text-center text-xl rounded-xl"
                            {...register("otp")}
                            autoFocus
                        />
                        <p className="text-[10px] text-gray-500 text-center mt-1">
                            Check your inbox for the 6-digit code
                        </p>
                    </div>
                )}

                {error && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold rounded-xl">
                        {error}
                    </div>
                )}

                <Button
                    type="submit"
                    className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-emerald-500/20 rounded-xl"
                    disabled={isSubmitting}
                >
                    {isSubmitting
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <span className="flex items-center gap-2">
                            {showOTP ? "Verify & Sign In" : "Sign In"} <ArrowRight size={14} />
                        </span>
                    }
                </Button>

                {showOTP && (
                    <button
                        type="button"
                        onClick={() => setShowOTP(false)}
                        className="w-full text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
                    >
                        ← Back to sign in
                    </button>
                )}

                <p className="text-center text-xs text-gray-600">
                    Don&apos;t have an account?{" "}
                    <Link href="/register" className="text-emerald-400 hover:text-emerald-300 transition-colors font-black">
                        Get started free
                    </Link>
                </p>
            </form>
        </div>
    );
}
