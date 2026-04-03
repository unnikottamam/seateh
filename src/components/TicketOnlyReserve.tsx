"use client"

import React, { useState, useEffect, useRef } from "react"
import { useRealtimeSoldCounts } from "@/hooks/useRealtimeSoldCounts"
import { useForm, Controller } from "react-hook-form"

import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn, stripPhoneFormatting } from "@/lib/utils"
import { PhoneInput } from "@/components/ui/PhoneInput"
import { OtpBoxInput } from "@/components/ui/OtpBoxInput"
import { StatusDialog } from "@/components/ui/StatusDialog"

import {
    Ticket, Minus, Plus, Loader2, Mail, ShieldCheck,
    RefreshCw, AlertCircle, AlertTriangle, ArrowRight, Baby, Download, FileText, Lock, Receipt
} from "lucide-react"
import { calculateBreakdown, type OrderBreakdown, PLATFORM_FEE_TICKET } from "@/lib/feeCalculator"
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal"
import { loadStripe, type Stripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js"
import { normaliseTicketConfig, type EventTicketConfig } from "./admin/EventTicketTypesEditor"

// ─── Types ───────────────────────────────────────────────────────────────────

// Legacy — kept for backwards-compat with pages that still pass the old type
export interface TicketSubTypeConfig {
    label: string
    ageHint?: string
    price: number
    requiresSeat: boolean
}
export interface TicketTypeConfig {
    name: string
    price: number
    maxTickets: number
    description?: string
    hasSubTypes?: boolean
    subTypes?: TicketSubTypeConfig[]
}

interface TicketSelection {
    name: string
    categoryLabel?: string
    price: number
    quantity: number
    requiresSeat?: boolean
}

// ─── Stripe inner form ────────────────────────────────────────────────────────

function StripePaymentForm({
    total,
    orderId,
    onCancel,
    onSuccess,
}: {
    total: number
    orderId: string
    onCancel: () => void
    onSuccess: (orderId: string) => void
}) {
    const stripe = useStripe()
    const elements = useElements()
    const [processing, setProcessing] = useState(false)
    const [message, setMessage] = useState<string | null>(null)

    const handleSubmit = async (e: React.SyntheticEvent) => {
        e.preventDefault()
        if (!stripe || !elements) return
        setProcessing(true)
        setMessage(null)
        const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: "if_required" })
        if (error) {
            setMessage(error.message || "An unexpected error occurred.")
            setProcessing(false)
        } else if (paymentIntent?.status === "succeeded") {
            onSuccess(orderId)
        } else {
            setMessage("An unexpected error occurred.")
            setProcessing(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <PaymentElement />
            {message && <p className="text-red-400 text-sm">{message}</p>}
            <div className="flex justify-end gap-3 mt-2">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={onCancel} disabled={processing}>
                    Cancel
                </Button>
                <Button type="submit" disabled={processing || !stripe || !elements}>
                    {processing ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Processing…</> : `Pay $${total}`}
                </Button>
            </div>
        </form>
    )
}

// ─── OTP Step ────────────────────────────────────────────────────────────────

function OtpStep({
    otpId,
    expiresAt,
    firstName,
    lastName,
    email,
    totalQty,
    onSuccess,
    onCancel,
    onResend,
    resendLoading,
}: {
    otpId: string
    expiresAt: string
    firstName: string
    lastName: string
    email: string
    totalQty: number
    onSuccess: (orderId: string) => void
    onCancel: () => void
    onResend: () => void
    resendLoading: boolean
}) {
    const [code, setCode] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [secondsLeft, setSecondsLeft] = useState(() =>
        Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
    )

    useEffect(() => {
        const interval = setInterval(() => {
            setSecondsLeft(s => Math.max(0, s - 1))
        }, 1000)
        return () => clearInterval(interval)
    }, [])

    const mins = Math.floor(secondsLeft / 60)
    const secs = String(secondsLeft % 60).padStart(2, "0")
    const expired = secondsLeft === 0

    const confirmingRef = useRef(false)
    const handleConfirm = async () => {
        if (code.length !== 6) { setError("Please enter the 6-digit code."); return }
        if (confirmingRef.current) return
        confirmingRef.current = true
        setLoading(true)
        setError(null)
        try {
            const res = await fetch("/api/reservations/ticket-only-confirm", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ otpId, code, firstName, lastName, email }),
            })
            const data = await res.json()
            if (!res.ok) { setError(data.error || "Invalid code"); return }
            onSuccess(data.orderId)
        } catch {
            setError("An error occurred. Please try again.")
        } finally {
            setLoading(false)
            confirmingRef.current = false
        }
    }

    return (
        <div className="grid gap-6 py-2">
            <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                    <Mail size={20} className="text-emerald-400" />
                </div>
                <h3 className="font-bold text-white">Check your email</h3>
                <p className="text-sm text-gray-400">
                    We sent a 6-digit code to <span className="text-white font-medium">{email}</span>
                </p>
                <p className="text-xs text-gray-500">
                    Confirming <span className="text-emerald-400 font-bold">{totalQty} ticket{totalQty !== 1 ? "s" : ""}</span>
                </p>
            </div>

            <OtpBoxInput
                value={code}
                onChange={val => { setCode(val); setError(null) }}
                hasError={!!error}
            />

            {error && <p className="text-red-400 text-sm text-center">{error}</p>}

            <div className="text-center text-xs text-gray-500">
                {expired
                    ? <span className="text-red-400">Code expired.</span>
                    : <span>Expires in <span className="text-yellow-400 font-bold">{mins}:{secs}</span></span>
                }
            </div>

            <div className="flex justify-center">
                <Button type="button" variant="ghost" className="text-xs text-gray-500 hover:text-white" onClick={onResend} disabled={resendLoading}>
                    {resendLoading ? <Loader2 className="animate-spin w-3 h-3 mr-1" /> : <RefreshCw size={12} className="mr-1" />}
                    Resend code
                </Button>
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={onCancel} disabled={loading}>
                    Cancel
                </Button>
                <Button onClick={handleConfirm} disabled={loading || code.length !== 6 || expired}>
                    {loading ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Confirming…</> : <><ShieldCheck size={16} className="mr-2" />Confirm Reservation</>}
                </Button>
            </div>
        </div>
    )
}

// ─── Contact form schema ──────────────────────────────────────────────────────

const contactSchema = z.object({
    firstName: z.string().min(2, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
})
type ContactData = z.infer<typeof contactSchema>

// ─── Helpers ──────────────────────────────────────────────────────────────────
// (buildInitialQuantities removed in v2 — quantities initialised inline)

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
    eventId: string
    eventName: string
    isFree: boolean
    hasGateway: boolean
    /** v2 config object — or legacy TicketTypeConfig[] (auto-normalised) */
    ticketTypes?: TicketTypeConfig[]
    ticketConfig?: EventTicketConfig
    soldCounts: Record<string, number>
    orgSlug: string
    eventSlug: string
    /** compact=true when embedded in sidebar/inline — removes outer max-width centering */
    compact?: boolean
    faqs?: { question: string; answer: string; icon?: string | null }[]
    refundable?: boolean
    /** Called whenever the total selected quantity changes (used by mobile sheet to show count on button) */
    onTotalChange?: (total: number) => void
    salesClosed?: boolean
    feeConfig?: {
        feePaidBy: string
        taxPaidBy: string
        taxProvinceCode: string | null
        taxRatePercent: number
    }
}

export default function TicketOnlyReserve({
    eventId,
    eventName,
    isFree,
    hasGateway,
    ticketTypes,
    ticketConfig: ticketConfigProp,
    soldCounts: soldCountsProp,
    orgSlug,
    eventSlug,
    compact = false,
    faqs = [],
    refundable,
    onTotalChange,
    salesClosed,
    feeConfig,
}: Props) {
    const { data: session } = authClient.useSession()
    const [termsOpen, setTermsOpen] = useState(false)
    const [termsAccepted, setTermsAccepted] = useState(false)

    // Real-time sold counts — subscribes to order changes via Supabase Realtime
    // so all connected clients see capacity updates the moment any order is created,
    // paid, or cancelled. Also does an initial fetch on mount to bypass stale SSR prop.
    const { soldCounts, setSoldCounts } = useRealtimeSoldCounts(eventId, soldCountsProp)

    // Normalise: accept either a v2 config object or legacy array
    const config: EventTicketConfig = ticketConfigProp
        ? normaliseTicketConfig(ticketConfigProp)
        : normaliseTicketConfig(ticketTypes)

    const { categories, ticketTypes: configTypes = [] } = config

    // Quantities keyed as "TypeName::CategoryLabel" (with categories) or "TypeName" (no categories)
    const [quantities, setQuantities] = useState<Record<string, number>>(() => {
        const init: Record<string, number> = {}
        configTypes.forEach(tt => {
            if (categories.length > 0) {
                categories.forEach(cat => {
                    if (!(tt.disabledCategories || []).includes(cat.label)) {
                        init[`${tt.name}::${cat.label}`] = 0
                    }
                })
            } else {
                init[tt.name] = 0
            }
        })
        return init
    })

    // Checkout dialog state
    const [checkoutOpen, setCheckoutOpen] = useState(false)
    const [step, setStep] = useState<"contact" | "otp" | "stripe">("contact")
    const [otpData, setOtpData] = useState<{ otpId: string; expiresAt: string } | null>(null)
    const [stripeData, setStripeData] = useState<{ clientSecret: string; orderId: string; publishableKey: string } | null>(null)
    const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null)
    const [resendLoading, setResendLoading] = useState(false)
    const [statusConfig, setStatusConfig] = useState<any>({ open: false })
    const [showCancelConfirm, setShowCancelConfirm] = useState(false)
    const contactRef = useRef<ContactData | null>(null)
    const paymentSucceededRef = useRef(false)
    const stripeDataRef = useRef(stripeData)
    // keep ref in sync so doClose always sees the latest orderId
    stripeDataRef.current = stripeData
    const [orderId, setOrderId] = useState<string | null>(null)

    // Lap policy acknowledgment
    const [lapPolicyAcknowledged, setLapPolicyAcknowledged] = useState(false)
    const [pendingLapAction, setPendingLapAction] = useState<{ typeName: string; catLabel: string; val: number } | null>(null)

    const { register, handleSubmit, watch, setValue, control, formState: { errors, isSubmitting } } = useForm<ContactData>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            firstName: session?.user?.name?.split(" ")[0] || "",
            lastName: session?.user?.name?.split(" ").slice(1).join(" ") || "",
            email: session?.user?.email || "",
            phone: "",
        },
    })


    // ── Quantity setters ───────────────────────────────────────────────────────

    const setCatQty = (typeName: string, catLabel: string, val: number) => {
        const tt = configTypes.find(t => t.name === typeName)
        if (!tt) return
        const cat = categories.find(c => c.label === catLabel)
        const isLap = cat && cat.requiresSeat === false
        const currentQty = quantities[`${typeName}::${catLabel}`] || 0
        // First time selecting a lap seat — require acknowledgment
        if (isLap && val > 0 && currentQty === 0 && !lapPolicyAcknowledged) {
            setPendingLapAction({ typeName, catLabel, val })
            return
        }
        const totalAvailable = tt.maxTickets - (soldCounts[typeName] || 0)
        const otherCatQty = categories
            .filter(c => c.label !== catLabel && !(tt.disabledCategories || []).includes(c.label))
            .reduce((sum, c) => sum + (quantities[`${typeName}::${c.label}`] || 0), 0)
        const maxForThis = totalAvailable - otherCatQty
        setQuantities(prev => ({
            ...prev,
            [`${typeName}::${catLabel}`]: Math.max(0, Math.min(val, maxForThis)),
        }))
    }

    const confirmLapPolicy = () => {
        setLapPolicyAcknowledged(true)
        if (pendingLapAction) {
            const { typeName, catLabel, val } = pendingLapAction
            const tt = configTypes.find(t => t.name === typeName)
            if (tt) {
                const totalAvailable = tt.maxTickets - (soldCounts[typeName] || 0)
                const otherCatQty = categories
                    .filter(c => c.label !== catLabel && !(tt.disabledCategories || []).includes(c.label))
                    .reduce((sum, c) => sum + (quantities[`${typeName}::${c.label}`] || 0), 0)
                const maxForThis = totalAvailable - otherCatQty
                setQuantities(prev => ({
                    ...prev,
                    [`${typeName}::${catLabel}`]: Math.max(0, Math.min(val, maxForThis)),
                }))
            }
            setPendingLapAction(null)
        }
    }

    const cancelLapPolicy = () => {
        setPendingLapAction(null)
    }

    // ── No-category quantity setter ────────────────────────────────────────────

    const setBaseQty = (typeName: string, val: number) => {
        const tt = configTypes.find(t => t.name === typeName)
        if (!tt) return
        const totalAvailable = tt.maxTickets - (soldCounts[typeName] || 0)
        setQuantities(prev => ({
            ...prev,
            [typeName]: Math.max(0, Math.min(val, totalAvailable)),
        }))
    }

    // ── Build selections array ─────────────────────────────────────────────────

    const selections: TicketSelection[] = []
    for (const tt of configTypes) {
        if (categories.length > 0) {
            for (const cat of categories) {
                if ((tt.disabledCategories || []).includes(cat.label)) continue
                const qty = quantities[`${tt.name}::${cat.label}`] || 0
                if (qty > 0) {
                    selections.push({
                        name: tt.name,
                        categoryLabel: cat.label,
                        price: tt.prices[cat.label] ?? 0,
                        quantity: qty,
                        requiresSeat: cat.requiresSeat,
                    })
                }
            }
        } else {
            const qty = quantities[tt.name] || 0
            if (qty > 0) {
                selections.push({
                    name: tt.name,
                    price: tt.basePrice || 0,
                    quantity: qty,
                })
            }
        }
    }

    const totalQty = selections.reduce((s, t) => s + t.quantity, 0)
    const subtotal = selections.reduce((s, t) => s + t.price * t.quantity, 0)
    const breakdown: OrderBreakdown = isFree
        ? { subtotal: 0, platformFee: 0, taxAmount: 0, total: 0 }
        : calculateBreakdown({
            subtotal,
            ticketCount: totalQty,
            eventType: 'TICKET_ONLY',
            feePaidBy: feeConfig?.feePaidBy ?? 'ATTENDEE',
            taxPaidBy: feeConfig?.taxPaidBy ?? 'ATTENDEE',
            taxRatePercent: feeConfig?.taxRatePercent ?? 0,
        })
    const totalAmount = isFree ? 0 : breakdown.total

    const lapQty = selections.filter(s => s.requiresSeat === false).reduce((n, s) => n + s.quantity, 0)
    const adultQty = selections.filter(s => s.requiresSeat !== false).reduce((n, s) => n + s.quantity, 0)
    const onlyLapSelected = lapQty > 0 && adultQty === 0

    // Notify parent (e.g. mobile sheet button) whenever quantity changes
    React.useEffect(() => {
        onTotalChange?.(totalQty)
    }, [totalQty]) // eslint-disable-line react-hooks/exhaustive-deps

    // ── Checkout flow ──────────────────────────────────────────────────────────

    const openCheckout = () => {
        if (totalQty === 0) return
        paymentSucceededRef.current = false
        setStep("contact")
        setOtpData(null)
        setStripeData(null)
        setCheckoutOpen(true)
    }

    const doClose = () => {
        setCheckoutOpen(false)
        setStep("contact")
        setOtpData(null)
        setStripeData(null)
        paymentSucceededRef.current = false
    }

    const cancelPendingOrder = (orderId: string) => {
        fetch(`/api/orders/${orderId}/cancel`, { method: "POST" }).catch(() => {})
    }

    // Intercept close when on stripe step — show confirm dialog instead of closing immediately
    const requestClose = () => {
        if (step === "stripe" && stripeDataRef.current && !paymentSucceededRef.current) {
            setShowCancelConfirm(true)
        } else {
            doClose()
        }
    }

    const onContactSubmit = async (data: ContactData) => {
        contactRef.current = data

        if (isFree) {
            const res = await fetch("/api/reservations/ticket-only", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId,
                    email: data.email,
                    firstName: data.firstName,
                    lastName: data.lastName,
                    phone: data.phone,
                    ticketSelections: selections,
                }),
            })
            const result = await res.json()
            if (!res.ok) {
                setStatusConfig({ open: true, type: "error", title: "Could not send code", description: result.error || "Please try again." })
                return
            }
            setOtpData(result)
            setStep("otp")
        } else {
            if (!hasGateway) {
                setStatusConfig({ open: true, type: "error", title: "Payment Unavailable", description: "This organization has not configured a payment gateway." })
                return
            }
            const res = await fetch("/api/checkout/ticket", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    firstName: data.firstName,
                    lastName: data.lastName,
                    email: data.email,
                    phone: data.phone,
                    eventId,
                    ticketSelections: selections,
                }),
            })
            const result = await res.json()
            if (!res.ok) {
                const msg = result.error === "PAYMENT_GATEWAY_NOT_CONFIGURED"
                    ? "Ticket purchases are currently unavailable for this event. Please contact the organizer."
                    : result.message || result.error || "Checkout failed."
                setStatusConfig({ open: true, type: "error", title: "Checkout Failed", description: msg })
                return
            }
            if (result.clientSecret) {
                setStripePromise(loadStripe(result.stripePublishableKey))
                setStripeData(result)
                setStep("stripe")
            } else {
                handleSuccess(result.orderId)
            }
        }
    }

    const handleResend = async () => {
        if (!contactRef.current) return
        setResendLoading(true)
        try {
            const data = contactRef.current
            const res = await fetch("/api/reservations/ticket-only", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId,
                    email: data.email,
                    firstName: data.firstName,
                    lastName: data.lastName,
                    phone: data.phone,
                    ticketSelections: selections,
                }),
            })
            const result = await res.json()
            if (res.ok) setOtpData(result)
            else setStatusConfig({ open: true, type: "error", title: "Could not resend", description: result.error || "Please wait a moment." })
        } finally {
            setResendLoading(false)
        }
    }

    const handleSuccess = (id: string) => {
        paymentSucceededRef.current = true
        // Optimistically subtract the just-purchased quantities immediately.
        // The Supabase Realtime subscription will also fire shortly after and
        // re-fetch from the API to confirm the exact server-side count.
        setSoldCounts(prev => {
            const updated = { ...prev }
            for (const sel of selections) {
                updated[sel.name] = (updated[sel.name] || 0) + sel.quantity
            }
            return updated
        })
        setOrderId(id)
        doClose()
    }

    // ── Success screen ─────────────────────────────────────────────────────────
    if (orderId) {
        if (compact) {
            return (
                <div className="flex flex-col items-center gap-3 py-6 text-center rounded-2xl border border-emerald-500/20 bg-emerald-500/5">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                        <ShieldCheck size={22} className="text-emerald-400" />
                    </div>
                    <div className="space-y-1">
                        <p className="font-black text-white text-lg">Your tickets are confirmed!</p>
                        <p className="text-xs text-gray-400 max-w-xs mx-auto">
                            A confirmation with your order details has been sent to your email.
                        </p>
                    </div>
                    <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold"
                        onClick={() => window.open(`/tickets/${orderId}`, '_blank')}
                    >
                        <Download size={14} className="mr-1.5" />
                        Download Ticket
                    </Button>
                </div>
            )
        }
        return (
            <div className="flex flex-col items-center gap-6 py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <ShieldCheck size={36} className="text-emerald-400" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-3xl font-black text-white">You&apos;re in!</h2>
                    <p className="text-gray-400 text-sm max-w-sm mx-auto">
                        Your tickets have been confirmed. Check your email for a confirmation and receipt.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
                    <Button
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-6 h-11 font-bold"
                        onClick={() => window.open(`/tickets/${orderId}`, '_blank')}
                    >
                        <Download size={16} className="mr-2" />
                        Download Ticket PDF
                    </Button>
                    <Button asChild variant="outline" className="border-neutral-700 hover:bg-neutral-800 text-gray-300 rounded-xl px-6 h-11 font-bold">
                        <a href={`/events/${orgSlug}/${eventSlug}`}>
                            Back to Event
                        </a>
                    </Button>
                </div>
            </div>
        )
    }

    if (salesClosed) {
        return (
            <div className={cn("w-full", !compact && "max-w-lg mx-auto")}>
                <div className="flex flex-col items-center gap-3 p-5 rounded-2xl border border-rose-500/20 bg-rose-500/[0.05]">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20">
                        <Lock size={20} className="text-rose-400" />
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-black uppercase tracking-widest text-rose-400">Sales Closed</p>
                        <p className="text-xs text-gray-500 mt-1">Ticket sales for this event have ended.</p>
                    </div>
                </div>
            </div>
        )
    }

    // ── Ticket selector ────────────────────────────────────────────────────────
    return (
        <>
            <div className={cn("w-full space-y-3", !compact && "max-w-lg mx-auto space-y-4")}>
                {configTypes.length === 0 && (
                    <p className="text-center text-xs text-gray-600 uppercase tracking-widest font-bold py-4">
                        No tickets configured for this event.
                    </p>
                )}
                {configTypes.map(tt => {
                    const sold = soldCounts[tt.name] || 0
                    const available = tt.maxTickets - sold
                    const soldOut = available <= 0
                    const totalSelectedForType = categories.length > 0
                        ? categories.reduce((sum, cat) => sum + (quantities[`${tt.name}::${cat.label}`] || 0), 0)
                        : (quantities[tt.name] || 0)
                    const hasSelection = totalSelectedForType > 0

                    return (
                        <div
                            key={tt.name}
                            className={cn(
                                "rounded-2xl border transition-all duration-200",
                                compact ? "p-3.5" : "p-5",
                                soldOut
                                    ? "border-neutral-800 bg-neutral-900/30 opacity-60"
                                    : hasSelection
                                        ? "border-emerald-500/40 bg-emerald-500/[0.06]"
                                        : "border-neutral-800 bg-neutral-900/50 hover:border-neutral-700"
                            )}
                        >
                            {/* Type header */}
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="font-black text-white text-base leading-tight">{tt.name}</p>
                                        {soldOut && (
                                            <span className="px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[9px] font-black uppercase tracking-widest">
                                                Sold Out
                                            </span>
                                        )}
                                    </div>
                                    {tt.description && (
                                        <p className="text-xs text-gray-500 mt-0.5">{tt.description}</p>
                                    )}
                                    {!soldOut && (
                                        <p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest mt-1">
                                            {available} left
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Category rows */}
                            {!soldOut && categories.length > 0 && (
                                <div className="space-y-2">
                                    {categories.filter(cat => !(tt.disabledCategories || []).includes(cat.label)).map(cat => {
                                        const key = `${tt.name}::${cat.label}`
                                        const qty = quantities[key] || 0
                                        const otherQty = categories
                                            .filter(c => c.label !== cat.label)
                                            .reduce((sum, c) => sum + (quantities[`${tt.name}::${c.label}`] || 0), 0)
                                        const maxForThis = available - otherQty
                                        const price = tt.prices[cat.label] ?? 0
                                        const isLap = !cat.requiresSeat

                                        return (
                                            <React.Fragment key={cat.label}>
                                            <div
                                                className={cn(
                                                    "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 border transition-colors",
                                                    qty > 0
                                                        ? "border-emerald-500/25 bg-emerald-500/[0.04]"
                                                        : "border-neutral-700/50 bg-neutral-900/40"
                                                )}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className={cn("text-sm font-bold", isLap ? "text-amber-300" : "text-white")}>
                                                            {cat.label}
                                                        </span>
                                                        {isLap && (
                                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[9px] font-black uppercase tracking-widest">
                                                                <Baby size={9} />
                                                                Lap
                                                            </span>
                                                        )}
                                                    </div>
                                                    {cat.ageHint && (
                                                        <p className="text-[10px] text-gray-600 mt-0.5">{cat.ageHint}</p>
                                                    )}
                                                    <span className="text-sm font-black text-emerald-400">
                                                        {isFree ? "Free" : price === 0 ? "Free" : `$${price}`}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => setCatQty(tt.name, cat.label, qty - 1)}
                                                        disabled={qty === 0}
                                                        className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-neutral-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                    >
                                                        <Minus size={12} />
                                                    </button>
                                                    <span className="w-7 text-center font-black text-white text-base tabular-nums">{qty}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setCatQty(tt.name, cat.label, qty + 1)}
                                                        disabled={qty >= maxForThis}
                                                        className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-emerald-500/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                    >
                                                        <Plus size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                            {isLap && qty > 0 && (
                                                <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-500/[0.07] border border-amber-500/20">
                                                    <AlertTriangle size={11} className="text-amber-400 mt-0.5 shrink-0" />
                                                    <p className="text-[10px] text-amber-300/80 leading-relaxed">
                                                        One adult (18+) with their own valid ticket must accompany each lap child. Entry may be denied without compliance.
                                                    </p>
                                                </div>
                                            )}
                                            </React.Fragment>
                                        )
                                    })}
                                </div>
                            )}

                            {!soldOut && categories.length === 0 && (() => {
                                const qty = quantities[tt.name] || 0
                                const price = tt.basePrice || 0
                                return (
                                    <div className={cn(
                                        "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 border transition-colors",
                                        qty > 0 ? "border-emerald-500/25 bg-emerald-500/[0.04]" : "border-neutral-700/50 bg-neutral-900/40"
                                    )}>
                                        <span className="text-sm font-black text-emerald-400">
                                            {isFree ? "Free" : price === 0 ? "Free" : `$${price}`}
                                        </span>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setBaseQty(tt.name, qty - 1)}
                                                disabled={qty === 0}
                                                className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-neutral-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <Minus size={12} />
                                            </button>
                                            <span className="w-7 text-center font-black text-white text-base tabular-nums">{qty}</span>
                                            <button
                                                type="button"
                                                onClick={() => setBaseQty(tt.name, qty + 1)}
                                                disabled={qty >= available}
                                                className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-emerald-500/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                    </div>
                                )
                            })()}
                        </div>
                    )
                })}

                {/* Lap seat policy — shown when any lap ticket is selected */}
                {lapQty > 0 && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3.5 space-y-2">
                        <div className="flex items-center gap-2">
                            <AlertTriangle size={13} className="text-amber-400 shrink-0" />
                            <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">Lap Seat Policy</p>
                        </div>
                        <p className="text-[11px] text-amber-200/70 leading-relaxed">
                            Each lap ticket requires <strong className="text-amber-300">one accompanying adult (18+)</strong> with their own valid ticket. One adult may accommodate only one lap child. Entry may be denied if a 1:1 adult-to-lap-child ratio cannot be verified at the door. The ticket holder accepts full responsibility.
                        </p>
                        {lapQty > adultQty && (
                            <div className="flex items-start gap-2 pt-1.5 border-t border-amber-500/20">
                                <AlertTriangle size={11} className="text-red-400 mt-0.5 shrink-0" />
                                <p className="text-[10px] text-red-400 font-bold leading-relaxed">
                                    You have {lapQty} lap ticket{lapQty !== 1 ? 's' : ''} but only {adultQty} adult ticket{adultQty !== 1 ? 's' : ''}. Unaccompanied lap children may be denied entry.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Order summary + Buy button */}
                {totalQty > 0 ? (
                    <div className="space-y-2">
                        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 overflow-hidden">
                            <div className="divide-y divide-neutral-800/60">
                                {selections.map((sel, idx) => (
                                    <div key={idx} className="flex items-center justify-between px-4 py-2.5">
                                        <span className="text-sm text-gray-400">
                                            <span className="font-black text-white">{sel.quantity}×</span>{" "}
                                            {sel.categoryLabel ? `${sel.name} — ${sel.categoryLabel}` : sel.name}
                                            {sel.requiresSeat === false && (
                                                <span className="ml-1.5 text-[9px] text-amber-400 font-black uppercase tracking-widest">(lap)</span>
                                            )}
                                        </span>
                                        <span className="text-sm font-bold text-white tabular-nums">
                                            {isFree || sel.price === 0 ? "Free" : `$${(sel.price * sel.quantity).toFixed(2)}`}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="border-t border-emerald-500/15 bg-emerald-500/[0.06]">
                                {!isFree && breakdown.platformFee > 0 && (
                                    <div className="flex items-center justify-between px-4 py-1.5 border-b border-emerald-500/10">
                                        <span className="text-[10px] font-bold text-gray-500">Platform Fee</span>
                                        <span className="text-xs font-bold text-gray-400 tabular-nums">+${breakdown.platformFee.toFixed(2)}</span>
                                    </div>
                                )}
                                {!isFree && breakdown.taxAmount > 0 && (
                                    <div className="flex items-center justify-between px-4 py-1.5 border-b border-emerald-500/10">
                                        <span className="text-[10px] font-bold text-gray-500">Tax ({feeConfig?.taxRatePercent ?? 0}%)</span>
                                        <span className="text-xs font-bold text-gray-400 tabular-nums">+${breakdown.taxAmount.toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between px-4 py-3">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Total</span>
                                    <span className={cn("font-black text-emerald-400 tabular-nums", compact ? "text-lg" : "text-xl")}>
                                        {isFree ? "Free" : `$${totalAmount.toFixed(2)}`}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {onlyLapSelected && (
                            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25">
                                <AlertTriangle size={13} className="text-red-400 mt-0.5 shrink-0" />
                                <p className="text-[11px] text-red-400 font-bold leading-relaxed">
                                    Lap seats cannot be booked alone. Add at least one adult ticket above to continue.
                                </p>
                            </div>
                        )}
                        <Button
                            onClick={openCheckout}
                            disabled={onlyLapSelected}
                            className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Ticket size={15} />
                            {isFree ? "Get Tickets" : "Buy Tickets"}
                            <ArrowRight size={14} />
                        </Button>
                    </div>
                ) : (
                    <p className="text-center text-xs text-gray-600 uppercase tracking-widest font-bold py-2">
                        Select tickets above to continue
                    </p>
                )}
            </div>

            {/* ── Checkout Dialog ──────────────────────────────────────────── */}
            <Dialog open={checkoutOpen} onOpenChange={(o) => { if (!o) requestClose() }}>
                <DialogContent onOpenChange={requestClose} className="max-w-md p-0 border-neutral-800 bg-neutral-950">
                    <DialogHeader className="p-6 pb-0 pr-12">
                        <DialogTitle className="text-lg font-black text-white">
                            {step === "contact" && "Your Details"}
                            {step === "otp" && "Verify your email"}
                            {step === "stripe" && "Complete Payment"}
                        </DialogTitle>
                        {step === "contact" && (
                            <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900/60 overflow-hidden">
                                <div className="divide-y divide-neutral-800/60">
                                    {selections.map((sel, idx) => (
                                        <div key={idx} className="flex items-center justify-between px-4 py-2.5 gap-3">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[10px] font-black text-emerald-400 shrink-0">
                                                    {sel.quantity}
                                                </span>
                                                <span className="text-sm font-bold text-white truncate">
                                                    {sel.categoryLabel ? `${sel.name} — ${sel.categoryLabel}` : sel.name}
                                                </span>
                                                {sel.requiresSeat === false && (
                                                    <Baby size={12} className="text-amber-400 shrink-0" />
                                                )}
                                            </div>
                                            <span className="text-sm font-black text-emerald-400 tabular-nums shrink-0">
                                                {isFree || sel.price === 0 ? "Free" : `$${(sel.price * sel.quantity).toFixed(2)}`}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                                {!isFree && totalAmount > 0 && (
                                    <div className="border-t border-emerald-500/15 bg-emerald-500/[0.05]">
                                        {breakdown.platformFee > 0 && (
                                            <div className="flex items-center justify-between px-4 py-1.5 border-b border-emerald-500/10">
                                                <span className="text-[10px] text-gray-500">Platform Fee</span>
                                                <span className="text-xs font-bold text-gray-400 tabular-nums">+${breakdown.platformFee.toFixed(2)}</span>
                                            </div>
                                        )}
                                        {breakdown.taxAmount > 0 && (
                                            <div className="flex items-center justify-between px-4 py-1.5 border-b border-emerald-500/10">
                                                <span className="text-[10px] text-gray-500">Tax ({feeConfig?.taxRatePercent ?? 0}%)</span>
                                                <span className="text-xs font-bold text-gray-400 tabular-nums">+${breakdown.taxAmount.toFixed(2)}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center justify-between px-4 py-2.5">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Total</span>
                                            <span className="text-base font-black text-emerald-400 tabular-nums">${totalAmount.toFixed(2)}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </DialogHeader>

                    <div className="p-6 pt-5">
                        {step === "contact" && (
                            <form onSubmit={handleSubmit(onContactSubmit)} className="grid gap-4">
                                {!hasGateway && !isFree && (
                                    <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                                        <AlertCircle size={16} className="text-amber-400 mt-0.5 shrink-0" />
                                        <div>
                                            <p className="text-sm font-bold text-amber-400">Tickets Unavailable</p>
                                            <p className="text-xs text-gray-400 mt-1">Ticket purchases are currently unavailable for this event. Please contact the organizer.</p>
                                        </div>
                                    </div>
                                )}
                                {selections.some(s => s.requiresSeat === false) && (
                                    <div className="flex items-start gap-3 p-3.5 bg-amber-500/[0.08] border border-amber-500/25 rounded-xl">
                                        <AlertTriangle size={15} className="text-amber-400 mt-0.5 shrink-0" />
                                        <div>
                                            <p className="text-xs font-black text-amber-400 uppercase tracking-wider mb-1">Lap Seat Reminder</p>
                                            <p className="text-xs text-amber-200/70 leading-relaxed">
                                                Each lap child must be accompanied by one adult (18+) with their own valid ticket. Entry may be denied if this requirement is not met. By proceeding, you accept full responsibility.
                                            </p>
                                        </div>
                                    </div>
                                )}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="grid gap-1.5">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-emerald-500">First Name</Label>
                                        <Input
                                            placeholder="John"
                                            {...register("firstName")}
                                            className={cn("h-11 rounded-xl bg-neutral-900 border-neutral-800 text-white placeholder:text-neutral-600 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500/50", errors.firstName && "border-red-500")}
                                        />
                                        {errors.firstName && <p className="text-red-500 text-xs">{errors.firstName.message}</p>}
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Last Name</Label>
                                        <Input
                                            placeholder="Doe"
                                            {...register("lastName")}
                                            className={cn("h-11 rounded-xl bg-neutral-900 border-neutral-800 text-white placeholder:text-neutral-600 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500/50", errors.lastName && "border-red-500")}
                                        />
                                        {errors.lastName && <p className="text-red-500 text-xs">{errors.lastName.message}</p>}
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="grid gap-1.5">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Email Address</Label>
                                        <Input
                                            type="email"
                                            placeholder="john@example.com"
                                            {...register("email")}
                                            className={cn("h-11 rounded-xl bg-neutral-900 border-neutral-800 text-white placeholder:text-neutral-600 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500/50", errors.email && "border-red-500")}
                                        />
                                        {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Phone</Label>
                                        <Controller
                                            name="phone"
                                            control={control}
                                            render={({ field }) => (
                                                <PhoneInput
                                                    {...field}
                                                    id="phone"
                                                    className={cn("h-11 rounded-xl bg-neutral-900 border-neutral-800 text-white placeholder:text-neutral-600 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-500/50", errors.phone && "border-red-500")}
                                                />
                                            )}
                                        />
                                        {errors.phone && <p className="text-red-500 text-xs">{errors.phone.message}</p>}
                                    </div>
                                </div>
                                {isFree && (
                                    <div className="flex items-center gap-3 p-3.5 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                                            <ShieldCheck size={14} className="text-emerald-400" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-emerald-400">Free Event</p>
                                            <p className="text-xs text-gray-500 mt-0.5">We&apos;ll email you a confirmation code.</p>
                                        </div>
                                    </div>
                                )}
                                {/* T&C consent */}
                                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-neutral-800 bg-neutral-900/40">
                                    <input
                                        type="checkbox"
                                        id="tc-ticket"
                                        checked={termsAccepted}
                                        onChange={e => setTermsAccepted(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 rounded border-neutral-600 bg-neutral-800 accent-emerald-500 cursor-pointer shrink-0"
                                    />
                                    <label htmlFor="tc-ticket" className="text-xs text-gray-400 leading-relaxed cursor-pointer">
                                        I agree to the{" "}
                                        <button
                                            type="button"
                                            onClick={() => setTermsOpen(true)}
                                            className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 font-bold"
                                        >
                                            Terms & Conditions
                                        </button>
                                        {" "}for this event.
                                    </label>
                                </div>

                                <div className="flex items-center gap-3 pt-2 mt-1 border-t border-neutral-800">
                                    <Button type="button" variant="ghost" className="mr-auto hover:bg-neutral-900 text-gray-500 hover:text-white h-10 px-4 rounded-xl" onClick={doClose}>
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting || (!isFree && !hasGateway) || !termsAccepted}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black h-10 px-5 rounded-xl shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                                    >
                                        {isSubmitting
                                            ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Please wait…</>
                                            : isFree
                                                ? <><Mail size={14} className="mr-2" />Send Code</>
                                                : <>Continue to Payment <ArrowRight size={14} className="ml-2" /></>
                                        }
                                    </Button>
                                </div>
                            </form>
                        )}

                        {step === "otp" && otpData && contactRef.current && (
                            <OtpStep
                                otpId={otpData.otpId}
                                expiresAt={otpData.expiresAt}
                                firstName={contactRef.current.firstName}
                                lastName={contactRef.current.lastName}
                                email={contactRef.current.email}
                                totalQty={totalQty}
                                onSuccess={handleSuccess}
                                onCancel={doClose}
                                onResend={handleResend}
                                resendLoading={resendLoading}
                            />
                        )}

                        {step === "stripe" && stripeData && stripePromise && (
                            <Elements stripe={stripePromise} options={{ clientSecret: stripeData.clientSecret, appearance: { theme: "night" } }}>
                                <StripePaymentForm
                                    total={totalAmount}
                                    orderId={stripeData.orderId}
                                    onCancel={requestClose}
                                    onSuccess={(oid) => { paymentSucceededRef.current = true; handleSuccess(oid); }}
                                />
                            </Elements>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <StatusDialog
                open={statusConfig.open}
                onOpenChange={(o: boolean) => setStatusConfig((p: any) => ({ ...p, open: o }))}
                {...statusConfig}
            />

            <StatusDialog
                open={showCancelConfirm}
                onOpenChange={setShowCancelConfirm}
                type="confirm"
                title="Cancel Checkout?"
                description="Are you sure? Your ticket selection will be released."
                cancelLabel="Yes, Cancel"
                confirmLabel="Keep Going"
                onConfirm={() => setShowCancelConfirm(false)}
                onCancelClick={() => {
                    if (stripeDataRef.current) cancelPendingOrder(stripeDataRef.current.orderId)
                    setShowCancelConfirm(false)
                    doClose()
                }}
            />

            <TermsAndConditionsModal
                open={termsOpen}
                onClose={() => setTermsOpen(false)}
                faqs={faqs}
                refundable={refundable}
            />

            {/* Lap Policy Acknowledgment Dialog */}
            <Dialog open={!!pendingLapAction} onOpenChange={(o) => { if (!o) cancelLapPolicy() }}>
                <DialogContent className="max-w-md p-0 border-neutral-800 bg-neutral-950">
                    <DialogHeader className="p-6 pb-0">
                        <DialogTitle className="flex items-center gap-2 text-amber-400 font-black text-lg">
                            <AlertTriangle size={18} className="shrink-0" />
                            Lap Seat Policy
                        </DialogTitle>
                    </DialogHeader>
                    <div className="p-6 pt-4 space-y-4">
                        <p className="text-sm text-gray-300 leading-relaxed">
                            By selecting a <strong className="text-amber-300">lap seat</strong>, you acknowledge the following policy:
                        </p>
                        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 space-y-3">
                            <p className="text-sm text-amber-200/80 leading-relaxed">
                                Each lap ticket holder must be accompanied by <strong className="text-amber-300">one adult (18 years or older)</strong> who holds their own valid ticket. One adult may accommodate <strong className="text-amber-300">only one lap child per seat</strong>.
                            </p>
                            <p className="text-xs text-amber-400/70 leading-relaxed border-t border-amber-500/20 pt-3">
                                Entry may be denied if a 1:1 adult-to-lap-child ratio cannot be verified at the door. The ticket holder accepts full responsibility for compliance with this policy.
                            </p>
                        </div>
                        <div className="flex items-center gap-3 pt-2">
                            <Button
                                type="button"
                                variant="ghost"
                                className="hover:bg-neutral-900 text-gray-500 hover:text-white h-10 px-4 rounded-xl"
                                onClick={cancelLapPolicy}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                onClick={confirmLapPolicy}
                                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-black h-10 px-5 rounded-xl"
                            >
                                I Understand — Add Lap Seat
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
