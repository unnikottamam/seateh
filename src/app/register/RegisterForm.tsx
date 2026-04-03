"use client";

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
import { Loader2, ArrowRight, Check, X, ShieldCheck, Eye, EyeOff } from "lucide-react";

const formSchema = z.object({
    name: z.string().min(2, "Organization name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Phone number must be at least 10 characters"),
    address: z.string().min(5, "Address must be at least 5 characters"),
    password: z.string()
        .min(8, "Password must be at least 8 characters")
        .regex(/[A-Z]/, "Must contain at least one uppercase letter")
        .regex(/[a-z]/, "Must contain at least one lowercase letter")
        .regex(/[0-9]/, "Must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Must contain at least one special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof formSchema>;

const passwordRequirements = [
    { label: "At least 8 characters", regex: /.{8,}/ },
    { label: "Uppercase & lowercase", regex: /(?=.*[a-z])(?=.*[A-Z])/ },
    { label: "At least one number", regex: /\d/ },
    { label: "Special character", regex: /[^A-Za-z0-9]/ },
];

export default function RegisterForm() {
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
                setError(result.error.message || "Registration failed. Please try again.");
                return;
            }

            router.push("/login?registered=true");
        } catch {
            setError("An unexpected error occurred. Please try again.");
        }
    };

    if (isPending || session?.user) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 backdrop-blur-sm p-8">
            {/* Form header */}
            <div className="flex items-center gap-3 mb-7">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                    <ShieldCheck size={18} className="text-emerald-400" />
                </div>
                <div>
                    <h2 className="text-xl font-black text-white tracking-tight leading-none">Create your account</h2>
                    <p className="text-xs text-gray-500 mt-0.5 font-medium">All fields are required to get started</p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {/* Organization name + email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="name" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Organization Name
                        </Label>
                        <Input
                            id="name"
                            placeholder="Acme Events Ltd."
                            className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                            {...register("name")}
                        />
                        {errors.name && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.name.message}</p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="email" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Email Address
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="hello@yourevents.ca"
                            className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                            {...register("email")}
                        />
                        {errors.email && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.email.message}</p>
                        )}
                    </div>
                </div>

                {/* Phone + address */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="phone" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Phone Number
                        </Label>
                        <Controller
                            name="phone"
                            control={control}
                            render={({ field }) => (
                                <PhoneInput
                                    {...field}
                                    id="phone"
                                    className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                                />
                            )}
                        />
                        {errors.phone && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.phone.message}</p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="address" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Office Address
                        </Label>
                        <Input
                            id="address"
                            placeholder="123 King St, Toronto, ON"
                            className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl"
                            {...register("address")}
                        />
                        {errors.address && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.address.message}</p>
                        )}
                    </div>
                </div>

                {/* Passwords */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="password" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Password
                        </Label>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl pr-11"
                                {...register("password")}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                                tabIndex={-1}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.password.message}</p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="confirmPassword" className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            Confirm Password
                        </Label>
                        <div className="relative">
                            <Input
                                id="confirmPassword"
                                type={showConfirmPassword ? "text" : "password"}
                                className="h-11 bg-neutral-950/50 border-neutral-800 focus:ring-emerald-500/20 font-medium rounded-xl pr-11"
                                {...register("confirmPassword")}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                                tabIndex={-1}
                                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                            >
                                {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                        </div>
                        {errors.confirmPassword && (
                            <p className="text-red-400 text-[10px] font-bold">{errors.confirmPassword.message}</p>
                        )}
                    </div>
                </div>

                {/* Password strength indicator */}
                <div className="bg-neutral-950/60 border border-neutral-800 rounded-xl p-4">
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-3">Password requirements</p>
                    <div className="grid grid-cols-2 gap-2">
                        {passwordRequirements.map((req) => {
                            const isMet = req.regex.test(passwordValue);
                            return (
                                <div key={req.label} className="flex items-center gap-2">
                                    <div className={`shrink-0 w-4 h-4 rounded-full flex items-center justify-center transition-colors ${isMet ? 'bg-emerald-500/20 text-emerald-400' : 'bg-neutral-900 text-gray-600'}`}>
                                        {isMet ? <Check size={10} strokeWidth={4} /> : <X size={10} strokeWidth={4} />}
                                    </div>
                                    <span className={`text-[10px] font-bold transition-colors ${isMet ? 'text-gray-300' : 'text-gray-600'}`}>
                                        {req.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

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
                        : <span className="flex items-center gap-2">Create My Account <ArrowRight size={14} /></span>
                    }
                </Button>

                <p className="text-center text-xs text-gray-600">
                    Already have an account?{" "}
                    <Link href="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors font-black">
                        Sign in
                    </Link>
                </p>
            </form>
        </div>
    );
}
