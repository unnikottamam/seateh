import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { authClient } from "@/lib/auth-client"
import { Loader2, Mail, ShieldCheck, RefreshCw } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { StatusDialog } from "@/components/ui/StatusDialog"
import { useState, useEffect, useRef } from "react"
import React from 'react'
import { loadStripe, type Stripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { Seat } from "@/hooks/useRealtimeSeats"

const contactSchema = z.object({
    firstName: z.string().min(2, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email address"),
})

type ContactData = z.infer<typeof contactSchema>

// ─── Stripe Payment Form ────────────────────────────────────────────────────

interface StripePaymentFormProps {
    total: number
    orderId: string
    onCancel: () => void
    onSuccess: (orderId: string) => void
}

function StripePaymentForm({ total, orderId, onCancel, onSuccess }: StripePaymentFormProps) {
    const stripe = useStripe()
    const elements = useElements()
    const [isProcessing, setIsProcessing] = useState(false)
    const [message, setMessage] = useState<string | null>(null)

    const handleSubmit = async (e: React.FormEvent) => {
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
                    {isProcessing ? <><Loader2 className="animate-spin w-4 h-4 mr-2" /> Processing...</> : `Pay $${total}`}
                </Button>
            </div>
        </form>
    )
}

// ─── OTP Step ────────────────────────────────────────────────────────────────

interface OtpStepProps {
    otpId: string
    expiresAt: string
    firstName: string
    lastName: string
    email: string
    seatCount: number
    onSuccess: (orderId: string) => void
    onCancel: () => void
    onResend: () => void
    resendLoading: boolean
}

function OtpStep({ otpId, expiresAt, firstName, lastName, email, seatCount, onSuccess, onCancel, onResend, resendLoading }: OtpStepProps) {
    const [code, setCode] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [secondsLeft, setSecondsLeft] = useState(0)

    useEffect(() => {
        const end = new Date(expiresAt).getTime()
        const tick = () => {
            const diff = Math.max(0, Math.floor((end - Date.now()) / 1000))
            setSecondsLeft(diff)
        }
        tick()
        const interval = setInterval(tick, 1000)
        return () => clearInterval(interval)
    }, [expiresAt])

    const mins = Math.floor(secondsLeft / 60)
    const secs = String(secondsLeft % 60).padStart(2, '0')
    const expired = secondsLeft === 0

    const handleConfirm = async () => {
        if (code.length !== 6) { setError('Please enter the 6-digit code.'); return }
        setLoading(true)
        setError(null)
        try {
            const res = await fetch('/api/reservations/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otpId, code, firstName, lastName, email }),
            })
            const data = await res.json()
            if (!res.ok) { setError(data.error || 'Invalid code'); return }
            onSuccess(data.orderId)
        } catch {
            setError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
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

            <div className="space-y-2">
                <Label className="text-gray-400 text-xs uppercase tracking-widest font-bold">Verification Code</Label>
                <Input
                    value={code}
                    onChange={e => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(null) }}
                    placeholder="000000"
                    maxLength={6}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    className="bg-neutral-900 border-neutral-800 text-white text-center text-2xl tracking-[0.5em] font-bold h-14"
                />
            </div>

            {error && <p className="text-red-400 text-sm text-center">{error}</p>}

            <div className="text-center text-xs text-gray-500">
                {expired ? (
                    <span className="text-red-400">Code expired.</span>
                ) : (
                    <span>Expires in <span className="text-yellow-400 font-bold">{mins}:{secs}</span></span>
                )}
            </div>

            <div className="flex justify-center gap-3 flex-wrap">
                <Button
                    type="button"
                    variant="ghost"
                    className="text-xs text-gray-500 hover:text-white"
                    onClick={onResend}
                    disabled={resendLoading}
                >
                    {resendLoading ? <Loader2 className="animate-spin w-3 h-3 mr-1" /> : <RefreshCw size={12} className="mr-1" />}
                    Resend code
                </Button>
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={onCancel} disabled={loading}>
                    Cancel
                </Button>
                <Button onClick={handleConfirm} disabled={loading || code.length !== 6 || expired}>
                    {loading ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Confirming...</> : <><ShieldCheck size={16} className="mr-2" />Confirm Reservation</>}
                </Button>
            </div>
        </div>
    )
}

// ─── Main CheckoutForm ───────────────────────────────────────────────────────

export interface CheckoutFormProps {
    selectedSeats: Seat[]
    total: number
    lockToken: string | null
    isFree?: boolean
    hasGateway?: boolean
    onCancel: () => void
    onSuccess: (orderId: string) => void
}

export default function CheckoutForm({ selectedSeats, total, lockToken, isFree = false, hasGateway = true, onCancel, onSuccess }: CheckoutFormProps) {
    const { data: session } = authClient.useSession()
    const [step, setStep] = useState<'contact' | 'otp' | 'stripe'>('contact')
    const [otpData, setOtpData] = useState<{ otpId: string; expiresAt: string } | null>(null)
    const [stripeData, setStripeData] = useState<{ clientSecret: string; orderId: string; publishableKey: string } | null>(null)
    const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null)
    const [resendLoading, setResendLoading] = useState(false)
    const [statusConfig, setStatusConfig] = useState<any>({ open: false })
    const [showCancelConfirm, setShowCancelConfirm] = useState(false)
    const contactRef = useRef<ContactData | null>(null)

    const defaultFirstName = session?.user?.name ? session.user.name.split(' ')[0] : ''
    const defaultLastName = session?.user?.name ? session.user.name.split(' ').slice(1).join(' ') : ''

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ContactData>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            firstName: defaultFirstName,
            lastName: defaultLastName,
            email: session?.user?.email || '',
        },
    })

    const onContactSubmit = async (data: ContactData) => {
        contactRef.current = data
        if (isFree) {
            // Free event → request OTP
            try {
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
            // Paid event → create payment intent
            if (!hasGateway) {
                setStatusConfig({ open: true, type: 'error', title: 'Payment Unavailable', description: 'This organization has not configured a payment gateway. Ticket purchase is currently unavailable.' })
                return
            }
            try {
                const res = await fetch('/api/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name: `${data.firstName} ${data.lastName}`.trim(),
                        email: data.email,
                        seats: selectedSeats,
                        lockToken,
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
                    const sp = loadStripe(result.stripePublishableKey)
                    setStripePromise(sp)
                    setStripeData(result)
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
                    <StripePaymentForm total={total} orderId={stripeData.orderId} onCancel={() => setShowCancelConfirm(true)} onSuccess={onSuccess} />
                </Elements>
                <StatusDialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm} type="confirm" title="Cancel Checkout?" description="Are you sure? The seats you have selected will be released." cancelLabel="Yes, Release Seats" confirmLabel="Keep Seats" onConfirm={() => setShowCancelConfirm(false)} onCancelClick={onCancel} />
            </>
        )
    }

    return (
        <>
            <form onSubmit={handleSubmit(onContactSubmit)} className="grid gap-4 py-4">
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
                <div className="grid gap-2 text-left">
                    <Label htmlFor="email" className="text-gray-300">Email</Label>
                    <Input id="email" type="email" placeholder="john@example.com" {...register('email')} className={cn('bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600', errors.email && 'border-red-500')} />
                    {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
                </div>
                {isFree && (
                    <div className="flex items-center gap-3 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                        <ShieldCheck size={16} className="text-emerald-400 flex-shrink-0" />
                        <p className="text-xs text-emerald-400 font-medium">Free event — we'll email you a code to confirm your reservation.</p>
                    </div>
                )}
                <div className="flex justify-end gap-3 mt-2">
                    <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white" onClick={() => setShowCancelConfirm(true)}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting || (!isFree && !hasGateway)}>
                        {isSubmitting ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Please wait...</> : isFree ? 'Send Confirmation Code' : 'Continue to Payment'}
                    </Button>
                </div>
            </form>
            <StatusDialog open={statusConfig.open} onOpenChange={(o: boolean) => setStatusConfig((p: any) => ({ ...p, open: o }))} {...statusConfig} />
            <StatusDialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm} type="confirm" title="Cancel Checkout?" description="Are you sure? The seats you have selected will be released." cancelLabel="Yes, Release Seats" confirmLabel="Keep Seats" onConfirm={() => setShowCancelConfirm(false)} onCancelClick={onCancel} />
        </>
    )
}
