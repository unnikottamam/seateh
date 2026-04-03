import { useForm, Controller } from "react-hook-form"

import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { authClient } from "@/lib/auth-client"
import { Loader2, Mail, ShieldCheck, RefreshCw, Minus, Plus, Baby, AlertCircle, Users } from "lucide-react"
import { OtpBoxInput } from "@/components/ui/OtpBoxInput"
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal"
import { Input } from "@/components/ui/input"
import { PhoneInput } from "@/components/ui/PhoneInput"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { cn, rowToLabel } from "@/lib/utils"
import { StatusDialog } from "@/components/ui/StatusDialog"
import { useState, useEffect, useRef } from "react"
import React from 'react'
import { loadStripe, type Stripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { Seat } from "@/hooks/useRealtimeSeats"
import type { SeatingSection } from "@/components/admin/SeatingBuilder"
import type { OrderBreakdown } from "@/lib/feeCalculator"

// ─── Types ────────────────────────────────────────────────────────────────────

interface SeatTicketSelection {
    sectionName: string
    subType?: string           // now optional for plain sections
    categoryLabel?: string     // v2: global category label
    price: number
    quantity: number
    requiresSeat: boolean
    attendees?: { firstName: string; lastName: string }[]
    lapSeatIds?: string[]      // seat IDs associated with lap children
}

const contactSchema = z.object({
    firstName: z.string().min(2, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
})

type ContactData = z.infer<typeof contactSchema>

// ─── Stripe Payment Form ────────────────────────────────────────────────────

function StripePaymentForm({ total, orderId, onCancel, onSuccess }: {
    total: number
    orderId: string
    onCancel: () => void
    onSuccess: (orderId: string) => void
}) {
    const stripe = useStripe()
    const elements = useElements()
    const [isProcessing, setIsProcessing] = useState(false)
    const [message, setMessage] = useState<string | null>(null)

    const handleSubmit = async (e: React.SyntheticEvent) => {
        e.preventDefault()
        if (!stripe || !elements) return
        setIsProcessing(true)
        setMessage(null)
        const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: 'if_required' })
        if (error) {
            setMessage(error.message || "An unexpected error occurred.")
            setIsProcessing(false)
        } else if (paymentIntent?.status === 'succeeded') {
            onSuccess(orderId)
        } else {
            setMessage("An unexpected error occurred.")
            setIsProcessing(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <PaymentElement />
            {message && <p className="text-red-500 text-sm">{message}</p>}
            <div className="flex justify-end gap-3 mt-4">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={onCancel} disabled={isProcessing}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isProcessing || !stripe || !elements}>
                    {isProcessing ? <><Loader2 className="animate-spin w-4 h-4 mr-2" /> Processing...</> : `Pay $${total.toFixed(2)}`}
                </Button>
            </div>
        </form>
    )
}

// ─── OTP Step ────────────────────────────────────────────────────────────────

function OtpStep({ otpId, expiresAt, firstName, lastName, email, phone, seatCount, onSuccess, onCancel, onResend, resendLoading }: {
    otpId: string
    expiresAt: string
    firstName: string
    lastName: string
    email: string
    phone: string
    seatCount: number
    onSuccess: (orderId: string) => void
    onCancel: () => void
    onResend: () => void
    resendLoading: boolean
}) {
    const [code, setCode] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [secondsLeft, setSecondsLeft] = useState(0)

    useEffect(() => {
        const end = new Date(expiresAt).getTime()
        const tick = () => { setSecondsLeft(Math.max(0, Math.floor((end - Date.now()) / 1000))) }
        tick()
        const interval = setInterval(tick, 1000)
        return () => clearInterval(interval)
    }, [expiresAt])

    const mins = Math.floor(secondsLeft / 60)
    const secs = String(secondsLeft % 60).padStart(2, '0')
    const expired = secondsLeft === 0

    const confirmingRef = useRef(false)
    const handleConfirm = async () => {
        if (code.length !== 6) { setError('Please enter the 6-digit code.'); return }
        if (confirmingRef.current) return
        confirmingRef.current = true
        setLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/reservations/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otpId, code, firstName, lastName, email, phone }),
            })
            const data = await res.json()
            if (!res.ok) { setError(data.error || 'Invalid code'); return }
            onSuccess(data.orderId)
        } catch {
            setError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
            confirmingRef.current = false
        }
    }

    return (
        <div className="grid gap-6 py-4">
            <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                    <Mail size={20} className="text-emerald-400" />
                </div>
                <h3 className="font-bold text-white">Check your email</h3>
                <p className="text-sm text-gray-400">
                    We sent a 6-digit code to <span className="text-white font-medium">{email}</span>
                </p>
                <p className="text-xs text-gray-500">
                    Confirming reservation of <span className="text-emerald-400 font-bold">{seatCount} {seatCount === 1 ? 'seat' : 'seats'}</span>
                </p>
            </div>
            <OtpBoxInput
                value={code}
                onChange={val => { setCode(val); setError(null) }}
                hasError={!!error}
            />
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <div className="text-center text-xs text-gray-500">
                {expired ? <span className="text-red-400">Code expired.</span> : <span>Expires in <span className="text-yellow-400 font-bold">{mins}:{secs}</span></span>}
            </div>
            <div className="flex justify-center gap-3 flex-wrap">
                <Button type="button" variant="ghost" className="text-xs text-gray-500 hover:text-white" onClick={onResend} disabled={resendLoading}>
                    {resendLoading ? <Loader2 className="animate-spin w-3 h-3 mr-1" /> : <RefreshCw size={12} className="mr-1" />}
                    Resend code
                </Button>
            </div>
            <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={onCancel} disabled={loading}>Cancel</Button>
                <Button onClick={handleConfirm} disabled={loading || code.length !== 6 || expired}>
                    {loading ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Confirming...</> : <><ShieldCheck size={16} className="mr-2" />Confirm Reservation</>}
                </Button>
            </div>
        </div>
    )
}

// ─── Categorize Step ──────────────────────────────────────────────────────────

function CategorizeStep({
    selectedSeats,
    sections,
    isFree,
    initialSelections,
    onConfirm,
    onBack,
}: {
    selectedSeats: Seat[]
    sections: SeatingSection[]
    isFree: boolean
    initialSelections?: SeatTicketSelection[]
    onConfirm: (selections: SeatTicketSelection[], adjustedTotal: number) => void
    onBack: () => void
}) {
    // Count selected seats per section
    const seatsBySectionName: Record<string, number> = {}
    for (const seat of selectedSeats) {
        seatsBySectionName[seat.type] = (seatsBySectionName[seat.type] || 0) + 1
    }

    // Only sections that have sub-types AND have seats selected
    const sectionsWithSubs = sections.filter(
        s => s.hasSubTypes && s.subTypes?.length && seatsBySectionName[s.name]
    )

    // key: "SectionName::SubLabel"
    const [qtys, setQtys] = useState<Record<string, number>>(() => {
        if (!initialSelections?.length) return {}
        const init: Record<string, number> = {}
        for (const sel of initialSelections) {
            init[`${sel.sectionName}::${sel.subType || ''}`] = sel.quantity
        }
        return init
    })

    // Lap child seat assignments: key = "secName::lap::i", value = seatId
    const [lapAssignments, setLapAssignments] = useState<Record<string, string>>({})

    const setQty = (secName: string, subLabel: string, val: number) => {
        setQtys(prev => ({ ...prev, [`${secName}::${subLabel}`]: Math.max(0, val) }))
    }

    // Validation: for each section with sub-types, seat-requiring qtys must equal seat count
    const sectionErrors: Record<string, string> = {}
    for (const sec of sectionsWithSubs) {
        const needed = seatsBySectionName[sec.name] || 0
        const assigned = (sec.subTypes || [])
            .filter(st => st.requiresSeat)
            .reduce((sum, st) => sum + (qtys[`${sec.name}::${st.label}`] || 0), 0)
        if (assigned !== needed) {
            sectionErrors[sec.name] = `Assign all ${needed} seat${needed !== 1 ? 's' : ''} (${assigned} / ${needed})`
        }
    }
    const isValid = Object.keys(sectionErrors).length === 0

    const buildResult = () => {
        const selections: SeatTicketSelection[] = []
        const lapCounter: Record<string, number> = {}

        for (const sec of sectionsWithSubs) {
            for (const st of sec.subTypes || []) {
                const qty = qtys[`${sec.name}::${st.label}`] || 0
                if (qty > 0) {
                    if (!st.requiresSeat) {
                        const lapIdx = lapCounter[sec.name] || 0
                        const lapSeatIds: string[] = []
                        for (let i = 0; i < qty; i++) {
                            const sid = lapAssignments[`${sec.name}::lap::${lapIdx + i}`]
                            if (sid) lapSeatIds.push(sid)
                        }
                        lapCounter[sec.name] = lapIdx + qty
                        selections.push({ sectionName: sec.name, subType: st.label, price: st.price, quantity: qty, requiresSeat: false, lapSeatIds })
                    } else {
                        selections.push({ sectionName: sec.name, subType: st.label, price: st.price, quantity: qty, requiresSeat: st.requiresSeat })
                    }
                }
            }
        }
        // Plain sections — add them at seat.price
        const plainSeatTotal = selectedSeats
            .filter(s => !sections.find(sec => sec.name === s.type)?.hasSubTypes)
            .reduce((sum, s) => sum + s.price, 0)

        const subTotal = selections.reduce((sum, sel) => sum + sel.price * sel.quantity, 0)
        return { selections, adjustedTotal: subTotal + plainSeatTotal }
    }

    return (
        <div className="space-y-5 py-2">
            <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-widest text-emerald-500">Categorize Your Seats</p>
                <p className="text-sm text-gray-400">
                    Some seat types offer different prices by category. Assign each seat to a category below.
                </p>
            </div>

            {sectionsWithSubs.map(sec => {
                const needed = seatsBySectionName[sec.name] || 0
                const assigned = (sec.subTypes || [])
                    .filter(st => st.requiresSeat)
                    .reduce((sum, st) => sum + (qtys[`${sec.name}::${st.label}`] || 0), 0)
                const remaining = needed - assigned

                // Lap child sub-types with qty > 0
                const lapSubTypes = (sec.subTypes || []).filter(
                    st => !st.requiresSeat && (qtys[`${sec.name}::${st.label}`] || 0) > 0
                )
                const sectionSeats = selectedSeats.filter(s => s.type === sec.name)

                return (
                    <div key={sec.name} className={cn(
                        "rounded-xl border p-4 space-y-3 transition-colors",
                        sectionErrors[sec.name]
                            ? "border-amber-500/30 bg-amber-500/[0.04]"
                            : "border-emerald-500/25 bg-emerald-500/[0.04]"
                    )}>
                        {/* Section header */}
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: sec.color }} />
                                <span className="font-black text-white text-sm">{sec.name}</span>
                                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                    {needed} seat{needed !== 1 ? 's' : ''}
                                </span>
                            </div>
                            {sectionErrors[sec.name] ? (
                                <span className="text-[10px] font-black text-amber-400 flex items-center gap-1">
                                    <AlertCircle size={11} />
                                    {sectionErrors[sec.name]}
                                </span>
                            ) : (
                                <span className="text-[10px] font-black text-emerald-400">All assigned ✓</span>
                            )}
                        </div>

                        {/* Sub-type rows */}
                        <div className="space-y-2">
                            {(sec.subTypes || []).map(st => {
                                const key = `${sec.name}::${st.label}`
                                const qty = qtys[key] || 0
                                const isLocked = !!initialSelections?.length && st.requiresSeat

                                return (
                                    <div key={st.label} className={cn(
                                        "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 border transition-colors",
                                        qty > 0 ? "border-emerald-500/25 bg-emerald-500/[0.04]" : "border-neutral-700/50 bg-neutral-900/40"
                                    )}>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-sm font-bold text-white">{st.label}</span>
                                                {!st.requiresSeat && (
                                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[9px] font-black uppercase tracking-widest">
                                                        <Baby size={9} />
                                                        Lap
                                                    </span>
                                                )}
                                            </div>
                                            {st.ageHint && <p className="text-[10px] text-gray-600 mt-0.5">{st.ageHint}</p>}
                                            <span className="text-sm font-black text-emerald-400">
                                                {isFree || st.price === 0 ? 'Free' : `$${st.price}`}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setQty(sec.name, st.label, qty - 1)}
                                                disabled={qty === 0 || isLocked}
                                                className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-neutral-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <Minus size={12} />
                                            </button>
                                            <span className="w-7 text-center font-black text-white text-base tabular-nums">{qty}</span>
                                            <button
                                                type="button"
                                                onClick={() => setQty(sec.name, st.label, qty + 1)}
                                                disabled={(st.requiresSeat && remaining <= 0) || isLocked}
                                                className="w-8 h-8 rounded-lg border border-neutral-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-emerald-500/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        {/* Lap child seat assignment */}
                        {lapSubTypes.length > 0 && (
                            <div className="mt-3 space-y-2 pt-3 border-t border-neutral-800">
                                <p className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                                    <Baby size={10} /> Lap Child Seating
                                </p>
                                {(() => {
                                    const rows: React.ReactNode[] = []
                                    let globalLapIdx = 0
                                    for (const st of lapSubTypes) {
                                        const qty = qtys[`${sec.name}::${st.label}`] || 0
                                        for (let i = 0; i < qty; i++) {
                                            const assignKey = `${sec.name}::lap::${globalLapIdx}`
                                            const currentGlobalIdx = globalLapIdx
                                            rows.push(
                                                <div key={assignKey} className="flex items-center gap-3 rounded-lg px-3 py-2 bg-amber-500/5 border border-amber-500/20">
                                                    <Baby size={12} className="text-amber-400 shrink-0" />
                                                    <span className="text-xs text-amber-300 flex-1">
                                                        Lap Child #{i + 1} ({st.label}) — Sitting with:
                                                    </span>
                                                    <select
                                                        value={lapAssignments[assignKey] || ''}
                                                        onChange={e => setLapAssignments(prev => ({ ...prev, [assignKey]: e.target.value }))}
                                                        className="bg-neutral-900 border border-neutral-700 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-amber-500/50"
                                                    >
                                                        <option value="">Select seat</option>
                                                        {sectionSeats.map(seat => {
                                                            const seatRowLabel = (seat as any).rowLabel || rowToLabel(seat.row)
                                                            return (
                                                                <option key={seat.id} value={seat.id}>
                                                                    Row {seatRowLabel}, Seat {seat.col}
                                                                </option>
                                                            )
                                                        })}
                                                    </select>
                                                </div>
                                            )
                                            globalLapIdx++
                                        }
                                    }
                                    return rows
                                })()}
                            </div>
                        )}
                    </div>
                )
            })}

            <div className="flex items-center gap-3 pt-2 border-t border-neutral-800">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-500 hover:text-white h-10 px-4 rounded-xl" onClick={onBack}>
                    Back
                </Button>
                <Button
                    onClick={() => { const r = buildResult(); onConfirm(r.selections, r.adjustedTotal) }}
                    disabled={!isValid}
                    className="ml-auto bg-emerald-600 hover:bg-emerald-700 text-white font-black h-10 px-5 rounded-xl shadow-lg shadow-emerald-600/20"
                >
                    Continue
                </Button>
            </div>
        </div>
    )
}


// ─── Main CheckoutForm ───────────────────────────────────────────────────────

export interface CheckoutFormProps {
    selectedSeats: Seat[]
    total: number
    breakdown?: OrderBreakdown
    taxRatePercent?: number
    lockToken: string | null
    isFree?: boolean
    hasGateway?: boolean
    sections?: SeatingSection[]
    /** Pre-built ticket selections from sequential seat picking (v2) */
    ticketSelections?: SeatTicketSelection[]
    faqs?: { question: string; answer: string; icon?: string | null }[]
    refundable?: boolean
    onCancel: () => void
    onSuccess: (orderId: string) => void
    onExtendTimer?: (newExpiry: number) => void
}

export default function CheckoutForm({
    selectedSeats,
    total,
    breakdown,
    taxRatePercent = 0,
    lockToken,
    isFree = false,
    hasGateway = true,
    sections = [],
    ticketSelections: incomingTicketSelections = [],
    faqs = [],
    refundable,
    onCancel,
    onSuccess,
    onExtendTimer,
}: CheckoutFormProps) {
    const { data: session } = authClient.useSession()
    const [step, setStep] = useState<'contact' | 'otp' | 'stripe'>('contact')
    const [termsOpen, setTermsOpen] = useState(false)
    const [termsAccepted, setTermsAccepted] = useState(false)
    const [otpData, setOtpData] = useState<{ otpId: string; expiresAt: string } | null>(null)
    const [stripeData, setStripeData] = useState<{ clientSecret: string; orderId: string; publishableKey: string } | null>(null)
    const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null)
    const [resendLoading, setResendLoading] = useState(false)
    const [statusConfig, setStatusConfig] = useState<any>({ open: false })
    const [showCancelConfirm, setShowCancelConfirm] = useState(false)
    const [showProceedConfirm, setShowProceedConfirm] = useState(false)
    const [pendingContactData, setPendingContactData] = useState<ContactData | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const contactRef = useRef<ContactData | null>(null)
    const [adjustedTotal, setAdjustedTotal] = useState<number>(total)
    const paymentSucceededRef = useRef(false)
    const stripeDataRef = useRef(stripeData)
    useEffect(() => { stripeDataRef.current = stripeData }, [stripeData])

    const cancelPendingOrder = (orderId: string) => {
        fetch(`/api/orders/${orderId}/cancel`, { method: 'POST' }).catch(() => {});
    }

    // Cancel the pending order if the component unmounts before payment completes
    // (covers Escape key, backdrop click, browser back — any close path)
    useEffect(() => {
        return () => {
            if (stripeDataRef.current && !paymentSucceededRef.current) {
                cancelPendingOrder(stripeDataRef.current.orderId);
            }
        };
    }, [])

    const { register, handleSubmit, watch, setValue, control, formState: { errors, isSubmitting } } = useForm<ContactData>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            firstName: session?.user?.name ? session.user.name.split(' ')[0] : '',
            lastName: session?.user?.name ? session.user.name.split(' ').slice(1).join(' ') : '',
            email: session?.user?.email || '',
            phone: '',
        },
    })


    const proceedAfterContact = (data: ContactData) => {
        setPendingContactData(data)
        setIsProcessing(true)
        setShowProceedConfirm(true)
    }

    const confirmProceed = async () => {
        if (!pendingContactData) return
        const data = pendingContactData
        setShowProceedConfirm(false)
        contactRef.current = data
        const checkoutTotal = incomingTicketSelections.length > 0
            ? incomingTicketSelections.reduce((s, sel) => s + sel.price * sel.quantity, 0)
            : total
        setAdjustedTotal(checkoutTotal)
        await submitCheckout(data, incomingTicketSelections, checkoutTotal)
        setIsProcessing(false)
    }


    const submitCheckout = async (data: ContactData, selections: SeatTicketSelection[], checkoutTotal: number) => {
        if (isFree) {
            try {
                const res = await fetch('/api/reservations/request-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        eventId: selectedSeats[0]?.eventId,
                        email: data.email,
                        firstName: data.firstName,
                        lastName: data.lastName,
                        phone: data.phone,
                        seatIds: selectedSeats.map(s => s.id),
                        lockToken,
                        ticketSelections: selections.length > 0 ? selections : undefined,
                    }),
                })
                const result = await res.json()
                if (!res.ok) {
                    setStatusConfig({ open: true, type: 'error', title: 'Could not send code', description: result.error || 'Please try again.' })
                    return
                }
                setOtpData(result)
                setStep('otp')
            } catch {
                setStatusConfig({ open: true, type: 'error', title: 'Error', description: 'An unexpected error occurred.' })
            }
        } else {
            if (!hasGateway) {
                setStatusConfig({ open: true, type: 'error', title: 'Payment Unavailable', description: 'This organization has not configured a payment gateway.' })
                return
            }
            try {
                const res = await fetch('/api/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        firstName: data.firstName,
                        lastName: data.lastName,
                        email: data.email,
                        phone: data.phone,
                        seats: selectedSeats,
                        lockToken,
                        ticketSelections: selections.length > 0 ? selections : undefined,
                    }),
                })
                const result = await res.json()
                if (!res.ok) {
                    const msg = result.error === 'PAYMENT_GATEWAY_NOT_CONFIGURED'
                        ? 'This organization has not configured a payment gateway.'
                        : result.message || result.error || 'Checkout failed.'
                    setStatusConfig({ open: true, type: 'error', title: 'Checkout Failed', description: msg })
                    return
                }
                if (result.clientSecret) {
                    setStripePromise(loadStripe(result.stripePublishableKey))
                    setStripeData(result)
                    if (result.lockExpiry && onExtendTimer) {
                        onExtendTimer(result.lockExpiry)
                    }
                    setStep('stripe')
                } else if (result.url) {
                    window.location.href = result.url
                } else {
                    onSuccess(result.orderId)
                }
            } catch {
                setStatusConfig({ open: true, type: 'error', title: 'Checkout Failed', description: 'An unexpected error occurred.' })
            }
        }
    }

    const handleResend = async () => {
        if (!contactRef.current) return
        setResendLoading(true)
        try {
            const data = contactRef.current
            const res = await fetch('/api/reservations/request-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventId: selectedSeats[0]?.eventId,
                    email: data.email,
                    firstName: data.firstName,
                    lastName: data.lastName,
                    seatIds: selectedSeats.map(s => s.id),
                    lockToken,
                    ticketSelections: incomingTicketSelections.length > 0 ? incomingTicketSelections : undefined,
                }),
            })
            const result = await res.json()
            if (res.ok) setOtpData(result)
            else setStatusConfig({ open: true, type: 'error', title: 'Could not resend', description: result.error || 'Please wait a moment and try again.' })
        } finally {
            setResendLoading(false)
        }
    }

    if (step === 'otp' && otpData && contactRef.current) {
        return (
            <>
                <OtpStep
                    otpId={otpData.otpId}
                    expiresAt={otpData.expiresAt}
                    firstName={contactRef.current.firstName}
                    lastName={contactRef.current.lastName}
                    email={contactRef.current.email}
                    phone={contactRef.current.phone}
                    seatCount={selectedSeats.length}
                    onSuccess={onSuccess}
                    onCancel={() => setShowCancelConfirm(true)}
                    onResend={handleResend}
                    resendLoading={resendLoading}
                />
                <StatusDialog open={statusConfig.open} onOpenChange={(o: boolean) => setStatusConfig((p: any) => ({ ...p, open: o }))} {...statusConfig} />
                <StatusDialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm} type="confirm" title="Cancel Reservation?" description="Are you sure? The seats you have selected will be released." cancelLabel="Yes, Release Seats" confirmLabel="Keep Seats" onConfirm={() => setShowCancelConfirm(false)} onCancelClick={onCancel} />
            </>
        )
    }

    if (step === 'stripe' && stripeData && stripePromise) {
        return (
            <>
                <Elements stripe={stripePromise} options={{ clientSecret: stripeData.clientSecret, appearance: { theme: 'night' } }}>
                    <StripePaymentForm total={adjustedTotal} orderId={stripeData.orderId} onCancel={() => setShowCancelConfirm(true)} onSuccess={(oid) => { paymentSucceededRef.current = true; onSuccess(oid); }} />
                </Elements>
                <StatusDialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm} type="confirm" title="Cancel Checkout?" description="Are you sure? The seats you have selected will be released." cancelLabel="Yes, Release Seats" confirmLabel="Keep Seats" onConfirm={() => setShowCancelConfirm(false)} onCancelClick={() => { cancelPendingOrder(stripeData.orderId); onCancel(); }} />
            </>
        )
    }

    // Contact step
    return (
        <>
            <form onSubmit={handleSubmit(proceedAfterContact)} className="grid gap-4 py-4">
                {!hasGateway && !isFree && (
                    <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                        <div className="text-red-400 mt-0.5">⚠</div>
                        <div>
                            <p className="text-sm font-bold text-red-400">Payment Not Available</p>
                            <p className="text-xs text-gray-400 mt-1">This organization has not configured a payment gateway. Please contact the event organizer.</p>
                        </div>
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-2 text-left">
                        <Label htmlFor="firstName" className="text-gray-300">First Name</Label>
                        <Input id="firstName" placeholder="John" {...register('firstName')} className={cn('bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600', errors.firstName && 'border-red-500')} />
                        {errors.firstName && <p className="text-red-500 text-xs">{errors.firstName.message}</p>}
                    </div>
                    <div className="grid gap-2 text-left">
                        <Label htmlFor="lastName" className="text-gray-300">Last Name</Label>
                        <Input id="lastName" placeholder="Doe" {...register('lastName')} className={cn('bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600', errors.lastName && 'border-red-500')} />
                        {errors.lastName && <p className="text-red-500 text-xs">{errors.lastName.message}</p>}
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-2 text-left">
                        <Label htmlFor="email" className="text-gray-300">Email</Label>
                        <Input id="email" type="email" placeholder="john@example.com" {...register('email')} className={cn('bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600', errors.email && 'border-red-500')} />
                        {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
                    </div>
                    <div className="grid gap-2 text-left">
                        <Label htmlFor="phone" className="text-gray-300">Phone</Label>
                        <Controller
                            name="phone"
                            control={control}
                            render={({ field }) => (
                                <PhoneInput
                                    {...field}
                                    id="phone"
                                    className={cn('bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600', errors.phone && 'border-red-500')}
                                />
                            )}
                        />
                        {errors.phone && <p className="text-red-500 text-xs">{errors.phone.message}</p>}
                    </div>
                </div>
                {isFree && (
                    <div className="flex items-center gap-3 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                        <ShieldCheck size={16} className="text-emerald-400 flex-shrink-0" />
                        <p className="text-xs text-emerald-400 font-medium">Free event — we'll email you a code to confirm your reservation.</p>
                    </div>
                )}
                {!isFree && (
                    <div className="flex items-center gap-3 p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                        <ShieldCheck size={16} className="text-amber-400 flex-shrink-0" />
                        <p className="text-xs text-amber-400 font-medium">Your seats are held for 5 minutes once you proceed to payment.</p>
                    </div>
                )}
                {/* Order breakdown */}
                {!isFree && breakdown && (
                    <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 overflow-hidden">
                        <div className="px-4 py-2.5 border-b border-neutral-800">
                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Order Summary</span>
                        </div>
                        <div className="px-4 py-3 space-y-1.5">
                            <div className="flex justify-between text-xs text-gray-400">
                                <span>Subtotal</span>
                                <span>${breakdown.subtotal.toFixed(2)}</span>
                            </div>
                            {breakdown.platformFee > 0 && (
                                <div className="flex justify-between text-xs text-gray-400">
                                    <span>Platform Fee</span>
                                    <span>${breakdown.platformFee.toFixed(2)}</span>
                                </div>
                            )}
                            {breakdown.taxAmount > 0 && (
                                <div className="flex justify-between text-xs text-gray-400">
                                    <span>Tax {taxRatePercent > 0 ? `(${taxRatePercent}%)` : ''}</span>
                                    <span>${breakdown.taxAmount.toFixed(2)}</span>
                                </div>
                            )}
                            {breakdown.platformFee === 0 && breakdown.taxAmount === 0 && (
                                <div className="flex items-center gap-1.5 text-xs text-emerald-400/80">
                                    <span>Fees &amp; taxes included in ticket price</span>
                                </div>
                            )}
                            <div className="flex justify-between text-sm font-bold text-white pt-1.5 border-t border-neutral-800">
                                <span>Total</span>
                                <span>${breakdown.total.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                )}
                {/* T&C consent */}
                <div className="flex items-start gap-3 p-3 rounded-xl border border-neutral-800 bg-neutral-900/40">
                    <input
                        type="checkbox"
                        id="tc-checkout"
                        checked={termsAccepted}
                        onChange={e => setTermsAccepted(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded border-neutral-600 bg-neutral-800 accent-emerald-500 cursor-pointer shrink-0"
                    />
                    <label htmlFor="tc-checkout" className="text-xs text-gray-400 leading-relaxed cursor-pointer">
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

                <div className="flex justify-end gap-3 mt-2">
                    <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={() => setShowCancelConfirm(true)}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting || isProcessing || (!isFree && !hasGateway) || !termsAccepted}>
                        {(isSubmitting || isProcessing)
                            ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Please wait...</>
                            : isFree ? 'Send Confirmation Code' : 'Continue to Payment'
                        }
                    </Button>
                </div>
            </form>
            <StatusDialog open={statusConfig.open} onOpenChange={(o: boolean) => setStatusConfig((p: any) => ({ ...p, open: o }))} {...statusConfig} />
            <StatusDialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm} type="confirm" title="Cancel Checkout?" description="Are you sure? The seats you have selected will be released." cancelLabel="Yes, Release Seats" confirmLabel="Keep Seats" onConfirm={() => setShowCancelConfirm(false)} onCancelClick={onCancel} />
            <StatusDialog open={showProceedConfirm} onOpenChange={(open) => { setShowProceedConfirm(open); if(!open) setIsProcessing(false); }} type="confirm" title="Ready for Payment?" description="Please ensure your email and name are correct before proceeding. You will not be able to return to edit this information once you enter the payment screen." cancelLabel="Cancel" confirmLabel="Proceed to Payment" onConfirm={confirmProceed} onCancelClick={() => { setShowProceedConfirm(false); setIsProcessing(false); }} />
            <TermsAndConditionsModal open={termsOpen} onClose={() => setTermsOpen(false)} faqs={faqs} refundable={refundable} />
        </>
    )
}
