"use client"

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight, Check, X, ShieldCheck, Eye, EyeOff } from "lucide-react";

const formSchema = z.object({
  name: z.string().min(2, "Organization Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 characters"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof formSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register, handleSubmit, watch, control, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({
    resolver: zodResolver(formSchema),
  });

  const passwordValue = watch("password", "");

  useEffect(() => {
    if (!isPending && session?.user) {
      router.push("/admin");
    }
  }, [isPending, session, router]);

  const onSubmit = async (data: RegisterFormValues) => {
    setError("");
    try {
      const result = await authClient.signUp.email({
        email: data.email,
        password: data.password,
        name: data.name,
        phone: data.phone,
        address: data.address,
      } as any);

      if (result.error) {
        setError(result.error.message || "Registration failed");
        return;
      }

      router.push("/login?registered=true");
    } catch {
      setError("An error occurred. Please try again.");
    }
  };

  const passwordRequirements = [
    { label: "At least 8 characters", regex: /.{8,}/ },
    { label: "Uppercase & lowercase", regex: /(?=.*[a-z])(?=.*[A-Z])/ },
    { label: "At least one number", regex: /\d/ },
    { label: "Special character", regex: /[^A-Za-z0-9]/ },
  ];

  if (isPending || session?.user) {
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
            <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2">Sign In</Link>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4 py-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.1),transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:60px_60px]" />

        <Card className="w-full max-w-lg bg-neutral-900/50 border-neutral-800 backdrop-blur-sm relative z-10 my-12">
          <CardHeader className="space-y-1">
            <div className="flex items-center gap-2 mb-2">
              <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                <ShieldCheck size={20} className="text-emerald-400" />
              </div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-emerald-500">Registration</p>
            </div>
            <CardTitle className="text-4xl font-black tracking-tighter italic uppercase bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">Join SeatEh</CardTitle>
            <CardDescription className="text-gray-500 font-medium uppercase tracking-widest text-[10px]">
              Ready to sell out your next event?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Organization Name</Label>
                  <Input
                    id="name"
                    placeholder="Acme Events Ltd."
                    className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                    {...register("name")}
                  />
                  {errors.name && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Direct Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                    {...register("email")}
                  />
                  {errors.email && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.email.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Phone Number</Label>
                  <Controller
                    name="phone"
                    control={control}
                    render={({ field }) => (
                      <PhoneInput
                        {...field}
                        id="phone"
                        className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                      />
                    )}
                  />
                  {errors.phone && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.phone.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Office Address</Label>
                  <Input
                    id="address"
                    placeholder="123 Event District, NY"
                    className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                    {...register("address")}
                  />
                  {errors.address && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.address.message}</p>}
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Secure Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl pr-12"
                        {...register("password")}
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
                    {errors.password && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.password.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        className="h-12 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl pr-12"
                        {...register("confirmPassword")}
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
                    {errors.confirmPassword && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider">{errors.confirmPassword.message}</p>}
                  </div>
                </div>

                <div className="bg-neutral-950/50 border border-neutral-800 p-4 rounded-xl space-y-3">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Security Requirements:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {passwordRequirements.map((req) => {
                      const isMet = req.regex.test(passwordValue);
                      return (
                        <div key={req.label} className="flex items-center gap-2">
                          <div className={`shrink-0 w-4 h-4 rounded-full flex items-center justify-center ${isMet ? 'bg-emerald-500/20 text-emerald-400' : 'bg-neutral-900 text-gray-600'}`}>
                            {isMet ? <Check size={10} strokeWidth={4} /> : <X size={10} strokeWidth={4} />}
                          </div>
                          <span className={`text-[10px] font-bold uppercase tracking-tighter transition-colors ${isMet ? 'text-gray-300' : 'text-gray-600'}`}>
                            {req.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-lg">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-emerald-500/20 rounded-xl" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="flex items-center gap-2">Register Organization <ArrowRight size={14} /></span>}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-neutral-800/50 pt-6">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-widest">
              Already have an account?{" "}
              <Link href="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors font-black">
                Login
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
          <p className="text-xs text-gray-600 uppercase tracking-widest">© 2026 SeatEh · Smarter Ticketing for Live Events</p>
        </div>
      </footer>
    </div>
  );
}
