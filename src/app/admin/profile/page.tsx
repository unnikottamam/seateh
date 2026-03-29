"use client"

import { useState, useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { useForm, Controller } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { Label } from "@/components/ui/label";
import { Loader2, User, Mail, Save, ShieldCheck, CreditCard, AlertTriangle } from "lucide-react";
import { StatusDialog } from "@/components/ui/StatusDialog";

const profileSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address").optional(),
    phone: z.string().optional().nullable(),
    address: z.string().optional().nullable()
});

type ProfileFormValues = z.infer<typeof profileSchema>;

function PaymentGatewaySection({ userId, sectionRef, highlighted }: { userId: string; sectionRef?: React.RefObject<HTMLDivElement | null>; highlighted?: boolean }) {
    const [gateways, setGateways] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [showAdd, setShowAdd] = useState(false)
    const [saving, setSaving] = useState(false)
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
    const [form, setForm] = useState({ label: '', publishableKey: '', secretKey: '', webhookSecret: '', isDefault: true })
    const [formError, setFormError] = useState('')

    useEffect(() => {
        fetch(`/api/organizations/${userId}/gateways`)
            .then(r => r.json())
            .then(data => { if (Array.isArray(data)) setGateways(data) })
            .finally(() => setLoading(false))
    }, [userId])

    const handleAdd = async (e: React.SyntheticEvent) => {
        e.preventDefault()
        setFormError('')
        setSaving(true)
        try {
            const res = await fetch(`/api/organizations/${userId}/gateways`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            })
            const data = await res.json()
            if (!res.ok) { setFormError(data.error || 'Failed to save'); return }
            setGateways(prev => {
                const updated = form.isDefault ? prev.map(g => ({ ...g, isDefault: false })) : prev
                return [...updated, data]
            })
            setShowAdd(false)
            setForm({ label: '', publishableKey: '', secretKey: '', webhookSecret: '', isDefault: true })
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (id: string) => {
        const res = await fetch(`/api/organizations/${userId}/gateways/${id}`, { method: 'DELETE' })
        if (res.ok) setGateways(prev => prev.filter(g => g.id !== id))
        setDeleteConfirm(null)
    }

    const handleSetDefault = async (id: string) => {
        const res = await fetch(`/api/organizations/${userId}/gateways/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isDefault: true }),
        })
        if (res.ok) setGateways(prev => prev.map(g => ({ ...g, isDefault: g.id === id })))
    }

    return (
        <div
            ref={sectionRef}
            id="payment-gateway"
            className={`rounded-3xl overflow-hidden shadow-2xl transition-all duration-500 ${highlighted ? 'ring-2 ring-amber-500/60 shadow-amber-500/10' : 'bg-neutral-900 border border-neutral-800'}`}
        >
            {/* Action-required banner when no gateways */}
            {!loading && gateways.length === 0 && !showAdd && (
                <div className="flex items-start gap-4 p-4 bg-amber-500/10 border-b border-amber-500/20">
                    <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle size={14} className="text-amber-400" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-amber-400">Action Required — Payment Setup Incomplete</p>
                        <p className="text-xs text-gray-400 mt-0.5">You need to add a payment gateway before you can sell tickets for paid events.</p>
                    </div>
                </div>
            )}

            <div className={`p-6 border-b flex items-center justify-between ${highlighted || (!loading && gateways.length === 0 && !showAdd) ? 'border-amber-500/20 bg-neutral-900' : 'border-neutral-800'}`}>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                        <CreditCard size={14} className="text-emerald-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white">Payment Gateway</h3>
                        <p className="text-xs text-gray-500 mt-0.5">Stripe credentials used to process ticket payments for your events.</p>
                    </div>
                </div>
                {!showAdd && (
                    <Button onClick={() => setShowAdd(true)} className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs">
                        + Add Gateway
                    </Button>
                )}
            </div>

            {loading ? (
                <div className="p-6 text-center text-gray-500 text-sm bg-neutral-900">Loading...</div>
            ) : (
                <div className="p-6 space-y-4 bg-neutral-900">
                    {gateways.length === 0 && !showAdd && (
                        <div className="text-center py-6 text-gray-600">
                            <p className="text-sm">No payment gateway configured.</p>
                            <p className="text-xs mt-1">Add your Stripe credentials to enable ticket sales.</p>
                        </div>
                    )}

                    {gateways.map(gw => (
                        <div key={gw.id} className={`p-4 rounded-2xl border ${gw.isDefault ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-neutral-800 bg-neutral-800/30'}`}>
                            <div className="flex items-start justify-between gap-4">
                                <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-white text-sm">{gw.label}</span>
                                        {gw.isDefault && <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">Default</span>}
                                    </div>
                                    <p className="text-xs text-gray-500 font-mono truncate">{gw.publishableKey}</p>
                                    <p className="text-[10px] text-gray-600">Secret key: ••••••••••••••••</p>
                                    {gw.hasWebhookSecret && <p className="text-[10px] text-gray-600">Webhook secret: ••••••••••••••••</p>}
                                </div>
                                <div className="flex gap-2 flex-shrink-0">
                                    {!gw.isDefault && (
                                        <button onClick={() => handleSetDefault(gw.id)} className="text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-emerald-400 transition-colors px-2 py-1 rounded-lg hover:bg-emerald-500/10">
                                            Set Default
                                        </button>
                                    )}
                                    <button onClick={() => setDeleteConfirm(gw.id)} className="text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-red-400 transition-colors px-2 py-1 rounded-lg hover:bg-red-500/10">
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}

                    {showAdd && (
                        <form onSubmit={handleAdd} className="p-5 border border-neutral-700 rounded-2xl space-y-4 bg-neutral-800/30">
                            <h4 className="text-sm font-bold text-white">Add Stripe Gateway</h4>
                            {formError && <p className="text-red-400 text-xs">{formError}</p>}
                            <div className="space-y-2">
                                <Label className="text-xs text-gray-400 uppercase tracking-widest">Label</Label>
                                <Input value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))} placeholder="Primary Stripe" className="h-10 bg-neutral-900 border-neutral-800 text-white" required />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs text-gray-400 uppercase tracking-widest">Publishable Key</Label>
                                <Input value={form.publishableKey} onChange={e => setForm(p => ({ ...p, publishableKey: e.target.value }))} placeholder="pk_live_..." className="h-10 bg-neutral-900 border-neutral-800 text-white font-mono text-xs" required />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs text-gray-400 uppercase tracking-widest">Secret Key <span className="text-red-400 ml-1 normal-case tracking-normal font-normal">Never shared — encrypted at rest</span></Label>
                                <Input type="password" value={form.secretKey} onChange={e => setForm(p => ({ ...p, secretKey: e.target.value }))} placeholder="sk_live_..." className="h-10 bg-neutral-900 border-neutral-800 text-white font-mono text-xs" required />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs text-gray-400 uppercase tracking-widest">Webhook Secret <span className="text-red-400 ml-1 normal-case tracking-normal font-normal">Required for payments</span></Label>
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-900/80 border border-neutral-700">
                                    <span className="text-[10px] text-gray-500 uppercase tracking-widest shrink-0">Stripe Endpoint URL</span>
                                    <code className="text-[11px] text-emerald-400 font-mono flex-1 truncate select-all">
                                        {(typeof window !== 'undefined' ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || '')}/api/webhooks/payments
                                    </code>
                                </div>
                                <p className="text-[10px] text-gray-600">Register this URL in your Stripe Dashboard → Developers → Webhooks, then paste the signing secret below.</p>
                                <Input type="password" value={form.webhookSecret} onChange={e => setForm(p => ({ ...p, webhookSecret: e.target.value }))} placeholder="whsec_..." className="h-10 bg-neutral-900 border-neutral-800 text-white font-mono text-xs" required />
                            </div>
                            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setForm(p => ({ ...p, isDefault: !p.isDefault }))}>
                                <input type="checkbox" checked={form.isDefault} onChange={e => setForm(p => ({ ...p, isDefault: e.target.checked }))} className="w-4 h-4 accent-emerald-500" onClick={e => e.stopPropagation()} />
                                <span className="text-sm text-gray-300">Set as default gateway for all events</span>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <Button type="button" variant="ghost" onClick={() => { setShowAdd(false); setFormError('') }} className="text-gray-400 hover:text-white">
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={saving} className="bg-emerald-700 hover:bg-emerald-600 text-white">
                                    {saving ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Saving...</> : 'Save Gateway'}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            )}

            <StatusDialog
                open={!!deleteConfirm}
                onOpenChange={(o: boolean) => { if (!o) setDeleteConfirm(null) }}
                type="confirm"
                title="Delete Gateway?"
                description="This will remove the payment gateway. Events using it as an override will fall back to the organization default."
                confirmLabel="Delete"
                cancelLabel="Keep"
                onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)}
                onCancelClick={() => setDeleteConfirm(null)}
            />
        </div>
    )
}

export default function ProfilePage() {
    const { data: session } = authClient.useSession();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [gatewayHighlighted, setGatewayHighlighted] = useState(false);
    const gatewayRef = useRef<HTMLDivElement>(null);

    const { register, handleSubmit, reset, control, formState: { errors } } = useForm<ProfileFormValues>({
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

    // Scroll to and highlight payment gateway section when navigated via hash
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.location.hash !== '#payment-gateway') return;
        const timer = setTimeout(() => {
            gatewayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setGatewayHighlighted(true);
            setTimeout(() => setGatewayHighlighted(false), 3000);
        }, 300);
        return () => clearTimeout(timer);
    }, []);

    const onSubmit = async (data: ProfileFormValues) => {
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            const res = await fetch('/api/users/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (res.ok) {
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
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-700 to-teal-600 flex items-center justify-center text-2xl font-black text-white shadow-lg shadow-emerald-700/30">
                        {(session?.user?.name as string || "U").charAt(0)}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white leading-tight">{session?.user?.name as string}</h2>
                        <div className="flex items-center gap-2 text-emerald-400 mt-1">
                            <ShieldCheck size={14} />
                            <span className="text-[10px] font-bold uppercase tracking-widest">{((session?.user as any)?.role as string)?.replace(/_/g, ' ')}</span>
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
                                className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 transition-all px-4"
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
                                className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 transition-all px-4 opacity-50 cursor-not-allowed"
                                {...register("email")}
                            />
                            {errors.email && <p className="text-red-500 text-xs mt-1 ml-1">{errors.email.message}</p>}
                            <p className="text-xs text-gray-500 mt-1 ml-1">Email address cannot be changed.</p>
                        </div>

                        {(session?.user as any)?.role === 'ORGANIZATION' && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="phone" className="text-sm font-medium text-gray-400 ml-1">
                                        Phone Number
                                    </Label>
                                    <Controller
                                        name="phone"
                                        control={control}
                                        render={({ field }) => (
                                            <PhoneInput
                                                {...field}
                                                id="phone"
                                                className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 transition-all px-4"
                                            />
                                        )}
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
                                        className="h-12 bg-neutral-950 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 transition-all px-4"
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
                            className="w-full h-12 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold transition-all shadow-lg shadow-emerald-700/30"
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

            <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-start gap-4">
                <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                    <ShieldCheck size={20} />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-gray-300">Account Security</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Your account is currently protected by local authentication. To change your password or enable two-factor authentication, please visit the security settings.
                    </p>
                </div>
            </div>

            {(session?.user as any)?.role === 'ORGANIZATION' && session?.user?.id && (
                <PaymentGatewaySection
                    userId={session.user.id}
                    sectionRef={gatewayRef}
                    highlighted={gatewayHighlighted}
                />
            )}
        </div>
    );
}
