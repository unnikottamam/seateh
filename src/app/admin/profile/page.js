"use client"

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, User, Mail, Save, ShieldCheck } from "lucide-react";

const profileSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address").optional(),
    phone: z.string().optional(),
    address: z.string().optional()
});

export default function ProfilePage() {
    const { data: session, update } = useSession();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(profileSchema),
    });

    useEffect(() => {
        async function fetchProfile() {
            try {
                const res = await fetch('/api/users/profile');
                if (res.ok) {
                    const data = await res.json();
                    reset({
                        name: data.name || '',
                        email: data.email || '',
                        phone: data.phone || '',
                        address: data.address || ''
                    });
                }
            } catch (err) {
                console.error('Failed to fetch profile', err);
            }
        }
        if (session?.user) {
            fetchProfile();
        }
    }, [session, reset]);

    const onSubmit = async (data) => {
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            const res = await fetch('/api/users/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (res.ok) {
                const result = await res.json();
                // Update navigation/header by updating the session
                await update({
                    ...session,
                    user: {
                        ...session?.user,
                        name: data.name
                        // Note: email is not updated since it's disabled, 
                        // and phone/address are not typically in the session object.
                    }
                });
                setMessage({ type: 'success', text: 'Profile updated successfully!' });
            } else {
                const err = await res.json();
                setMessage({ type: 'error', text: err.error || 'Failed to update profile' });
            }
        } catch (error) {
            console.error(error);
            setMessage({ type: 'error', text: 'An unexpected error occurred' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8 pb-10">
            <div className="flex flex-col gap-1">
                <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent">
                    Personal Settings
                </h1>
                <p className="text-gray-500 font-medium">
                    Manage your identity and account preferences.
                </p>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
                <div className="p-8 border-b border-neutral-800 bg-neutral-800/30 flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-2xl font-black text-white shadow-lg shadow-blue-500/20">
                        {(session?.user?.name || "U").charAt(0)}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white leading-tight">{session?.user?.name}</h2>
                        <div className="flex items-center gap-2 text-blue-500 mt-1">
                            <ShieldCheck size={14} />
                            <span className="text-[10px] font-bold uppercase tracking-widest">{session?.user?.role}</span>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6">
                    {message.text && (
                        <div className={`p-4 rounded-xl text-sm font-medium ${message.type === 'success'
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            : 'bg-red-500/10 text-red-500 border border-red-500/20'
                            }`}>
                            {message.text}
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="text-sm font-medium text-gray-400 ml-1 flex items-center gap-2">
                                <User size={14} />
                                Full Name
                            </Label>
                            <Input
                                id="name"
                                placeholder="Your full name"
                                className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all px-4"
                                {...register("name")}
                            />
                            {errors.name && <p className="text-red-500 text-xs mt-1 ml-1">{errors.name.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-sm font-medium text-gray-400 ml-1 flex items-center gap-2">
                                <Mail size={14} />
                                Email Address
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                disabled
                                placeholder="name@example.com"
                                className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all px-4 opacity-50 cursor-not-allowed"
                                {...register("email")}
                            />
                            {errors.email && <p className="text-red-500 text-xs mt-1 ml-1">{errors.email.message}</p>}
                            <p className="text-xs text-gray-500 mt-1 ml-1">Email address cannot be changed.</p>
                        </div>

                        {session?.user?.role === 'ORGANIZATION' && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="phone" className="text-sm font-medium text-gray-400 ml-1">
                                        Phone Number
                                    </Label>
                                    <Input
                                        id="phone"
                                        type="tel"
                                        placeholder="+1 (555) 000-0000"
                                        className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all px-4"
                                        {...register("phone")}
                                    />
                                    {errors.phone && <p className="text-red-500 text-xs mt-1 ml-1">{errors.phone.message}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="address" className="text-sm font-medium text-gray-400 ml-1">
                                        Address
                                    </Label>
                                    <Input
                                        id="address"
                                        placeholder="123 Event District, NY"
                                        className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all px-4"
                                        {...register("address")}
                                    />
                                    {errors.address && <p className="text-red-500 text-xs mt-1 ml-1">{errors.address.message}</p>}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="pt-6 border-t border-neutral-800">
                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-lg shadow-blue-500/20"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Updating Profile...
                                </>
                            ) : (
                                <>
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Changes
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>

            <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex items-start gap-4">
                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
                    <ShieldCheck size={20} />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-gray-300">Account Security</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Your account is currently protected by local authentication. To change your password or enable two-factor authentication, please visit the security settings.
                    </p>
                </div>
            </div>
        </div>
    );
}
