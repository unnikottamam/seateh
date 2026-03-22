"use client"

import { useEffect, useState, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight, MailCheck, BadgeCheck } from "lucide-react";

const formSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  otp: z.string().optional(),
});

type LoginFormValues = z.infer<typeof formSchema>;

function LoginContent() {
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

  const { register, handleSubmit, formState: { errors, isSubmitting }, getValues } = useForm<LoginFormValues>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setError("");
    try {
      if (showOTP && data.otp) {
        const result = await authClient.twoFactor.verifyOtp({ code: data.otp });
        if (result.error) {
          setError("Invalid or expired OTP code");
          return;
        }
        const role = (result.data?.user as any)?.role;
        window.location.href = (role === "ADMIN" || role === "SUPER_ADMIN") ? "/admin" : "/admin/events";
        return;
      }

      const result = await authClient.signIn.email({
        email: data.email,
        password: data.password,
      });

      if (result.error) {
        setError("Invalid email or password");
        return;
      }

      if ((result.data as any)?.twoFactorRedirect) {
        await authClient.twoFactor.sendOtp();
        setShowOTP(true);
        return;
      }

      const role = (result.data?.user as any)?.role;
      window.location.href = (role === "ADMIN" || role === "SUPER_ADMIN") ? "/admin" : "/admin/events";
    } catch {
      setError("An error occurred. Please try again.");
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060606] text-white overflow-x-hidden flex flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#060606]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-black tracking-tight hover:opacity-80 transition-opacity">
            Seat<span className="text-emerald-400">Eh</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/register" className="text-sm font-bold px-4 py-2 bg-emerald-500 text-black rounded-xl hover:bg-emerald-400 transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.1),transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:60px_60px]" />

        <Card className="w-full max-w-md bg-neutral-900/50 border-neutral-800 backdrop-blur-sm relative z-10 my-12">
          <CardHeader className="space-y-1">
            <CardTitle className="text-4xl font-black tracking-tighter italic uppercase bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">
              {showOTP ? "VERIFY OTP" : "WELCOME BACK"}
            </CardTitle>
            <CardDescription className="text-gray-500 font-medium uppercase tracking-widest text-[10px]">
              {showOTP ? `Enter the code sent to ${getValues("email")}` : "Access your organization dashboard"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {registered && !showOTP && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl mb-6 text-xs font-bold uppercase tracking-widest flex items-center gap-3">
                <div className="shrink-0 w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <MailCheck size={16} className="text-emerald-400" />
                </div>
                <span>Account created! Check your email to verify your account.</span>
              </div>
            )}
            {verified && !showOTP && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl mb-6 text-xs font-bold uppercase tracking-widest flex items-center gap-3">
                <div className="shrink-0 w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <BadgeCheck size={16} className="text-emerald-400" />
                </div>
                <span>Email verified successfully! You can now sign in.</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className={showOTP ? "hidden" : "space-y-6"}>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-black text-gray-400 uppercase tracking-widest">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                    {...register("email")}
                  />
                  {errors.email && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-xs font-black text-gray-400 uppercase tracking-widest">Password</Label>
                    <Link href="/forgot-password" className="text-[10px] text-emerald-500 hover:text-emerald-400 font-bold uppercase tracking-widest transition-colors">
                      Forgot Password?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                    {...register("password")}
                  />
                  {errors.password && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.password.message}</p>}
                </div>
              </div>

              {showOTP && (
                <div className="space-y-2">
                  <Label htmlFor="otp" className="text-xs font-black text-gray-400 uppercase tracking-widest">Verification Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="123456"
                    maxLength={6}
                    className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-black tracking-[0.5em] text-center text-xl rounded-xl"
                    {...register("otp")}
                    autoFocus
                  />
                  <p className="text-[10px] text-gray-500 font-medium uppercase tracking-widest text-center mt-2">
                    Check your inbox for the 6-digit code
                  </p>
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-lg">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-emerald-500/20 rounded-xl" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="flex items-center gap-2">{showOTP ? "Verify & Sign In" : "Sign In"} <ArrowRight size={14} /></span>}
              </Button>

              {showOTP && (
                <button
                  type="button"
                  onClick={() => setShowOTP(false)}
                  className="w-full text-[10px] text-gray-500 hover:text-white font-bold uppercase tracking-widest transition-colors"
                >
                  Back to Login
                </button>
              )}
            </form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-neutral-800/50 pt-6">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-widest">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-emerald-400 hover:text-emerald-300 transition-colors font-black">
                Register
              </Link>
            </p>
          </CardFooter>
        </Card>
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

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
