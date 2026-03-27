import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { authClient } from "@/lib/auth-client"
import { Loader2, Mail, ShieldCheck, RefreshCw, Minus, Plus, Baby, AlertCircle, Users } from "lucide-react"
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal"
import { Input } from "@/components/ui/input"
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

function OtpStep({ otpId, expiresAt, firstName, lastName, email, seatCount, onSuccess, onCancel, onResend, resendLoading }: {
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
                body: JSON.stringify({ otpId, code, firstName, lastName, email }),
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

// ─── Attendees Step ────────────────────────────────────────────────────────────

type AttendeeSlot = {
    label: string
    seatLabel?: string
    seatId?: string
    isLapChild: boolean
    sectionName: string
    subType?: string
    firstName: string
    lastName: string
}

function AttendeesStep({
    selectedSeats,
    ticketSelections,
    sections,
    contactFirstName,
    contactLastName,
    isFree,
    adjustedTotal,
    onConfirm,
    onBack,
}: {
    selectedSeats: Seat[]
    ticketSelections: SeatTicketSelection[]
    sections: SeatingSection[]
    contactFirstName: string
    contactLastName: string
    isFree: boolean
    adjustedTotal: number
    onConfirm: (finalSelections: SeatTicketSelection[]) => void
    onBack: () => void
}) {
    // Build seat label helper
    const getSeatLabel = (seat: Seat): string => {
        const rowLabel = (seat as any).rowLabel || rowToLabel(seat.row)
        return `Row ${rowLabel}, Seat ${seat.col}`
    }

    // Build slots
    const buildSlots = (): AttendeeSlot[] => {
        const slots: AttendeeSlot[] = []

        if (ticketSelections.length > 0) {
            // Group seats by section, sorted by row then col
            const seatsBySection: Record<string, Seat[]> = {}
            for (const seat of selectedSeats) {
                if (!seatsBySection[seat.type]) seatsBySection[seat.type] = []
                seatsBySection[seat.type].push(seat)
            }
            for (const key of Object.keys(seatsBySection)) {
                seatsBySection[key].sort((a, b) => a.row !== b.row ? a.row - b.row : a.col - b.col)
            }

            // Seat consumers per section
            const seatCursors: Record<string, number> = {}

            for (const sel of ticketSelections) {
                if (sel.requiresSeat) {
                    const seats = seatsBySection[sel.sectionName] || []
                    const cursor = seatCursors[sel.sectionName] || 0
                    for (let n = 0; n < sel.quantity; n++) {
                        const seat = seats[cursor + n]
                        slots.push({
                            label: `${sel.sectionName}${sel.subType ? ' — ' + sel.subType : ''} #${n + 1}`,
                            seatLabel: seat ? getSeatLabel(seat) : undefined,
                            seatId: seat?.id,
                            isLapChild: false,
                            sectionName: sel.sectionName,
                            subType: sel.subType,
                            firstName: '',
                            lastName: '',
                        })
                    }
                    seatCursors[sel.sectionName] = cursor + sel.quantity
                } else {
                    for (let n = 0; n < sel.quantity; n++) {
                        slots.push({
                            label: `Lap Child #${n + 1} (${sel.sectionName}${sel.subType ? ' — ' + sel.subType : ''})`,
                            isLapChild: true,
                            sectionName: sel.sectionName,
                            subType: sel.subType,
                            firstName: '',
                            lastName: '',
                        })
                    }
                }
            }
        } else {
            // Plain seats — sort by section name, row, col
            const sorted = [...selectedSeats].sort((a, b) => {
                if (a.type !== b.type) return a.type.localeCompare(b.type)
                if (a.row !== b.row) return a.row - b.row
                return a.col - b.col
            })
            for (const seat of sorted) {
                slots.push({
                    label: `Seat ${getSeatLabel(seat)} (${seat.type})`,
                    seatLabel: getSeatLabel(seat),
                    seatId: seat.id,
                    isLapChild: false,
                    sectionName: seat.type,
                    firstName: '',
                    lastName: '',
                })
            }
        }

        // Pre-fill first slot with contact info
        if (slots.length > 0) {
            slots[0].firstName = contactFirstName
            slots[0].lastName = contactLastName
        }

        return slots
    }

    const [slots, setSlots] = useState<AttendeeSlot[]>(() => buildSlots())

    const updateSlot = (idx: number, field: 'firstName' | 'lastName', value: string) => {
        setSlots(prev => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s))
    }

    const handleConfirm = () => {
        if (ticketSelections.length > 0) {
            // Embed attendees back into ticketSelections
            const finalSelections: SeatTicketSelection[] = ticketSelections.map(sel => {
                const matchingSlots = slots.filter(s =>
                    s.sectionName === sel.sectionName &&
                    s.subType === sel.subType &&
                    s.isLapChild === !sel.requiresSeat
                )
                return {
                    ...sel,
                    attendees: matchingSlots.map(s => ({ firstName: s.firstName, lastName: s.lastName }))
                }
            })
            onConfirm(finalSelections)
        } else {
            // Build new SeatTicketSelection entries from plain seats with attendees
            const sectionMap: Record<string, { seat: Seat; slot: AttendeeSlot }[]> = {}
            for (let i = 0; i < slots.length; i++) {
                const slot = slots[i]
                const seat = selectedSeats.find(s => s.id === slot.seatId)
                if (!seat) continue
                if (!sectionMap[seat.type]) sectionMap[seat.type] = []
                sectionMap[seat.type].push({ seat, slot })
            }
            const finalSelections: SeatTicketSelection[] = Object.entries(sectionMap).map(([secName, items]) => ({
                sectionName: secName,
                price: items[0].seat.price,
                quantity: items.length,
                requiresSeat: true,
                attendees: items.map(({ slot }) => ({ firstName: slot.firstName, lastName: slot.lastName }))
            }))
            onConfirm(finalSelections)
        }
    }

    const total = slots.length

    return (
        <div className="space-y-4 py-2">
            <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-widest text-emerald-500">Attendee Details</p>
                <p className="text-sm text-gray-400">Enter the name for each ticket holder.</p>
            </div>

            {/* Progress indicator */}
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                {total} attendee{total !== 1 ? 's' : ''}
            </div>

            {/* Scrollable slots */}
            <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
                {slots.map((slot, idx) => (
                    <div key={idx} className={cn(
                        "rounded-xl border p-3 space-y-3",
                        slot.isLapChild ? "border-amber-500/25 bg-amber-500/[0.04]" : "border-neutral-800 bg-neutral-900/30"
                    )}>
                        {/* Slot header */}
                        <div className="flex items-center gap-2 flex-wrap">
                            {slot.isLapChild && <Baby size={13} className="text-amber-400 shrink-0" />}
                            <span className={cn("text-xs font-black", slot.isLapChild ? "text-amber-300" : "text-white")}>
                                {slot.label}
                            </span>
                            {slot.seatLabel && (
                                <span className="text-[10px] text-gray-500 ml-auto">{slot.seatLabel}</span>
                            )}
                            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
                                Attendee {idx + 1} of {total}
                            </span>
                        </div>
                        {/* Name inputs */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="grid gap-1.5">
                                <Label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">First Name</Label>
                                <Input
                                    value={slot.firstName}
                                    onChange={e => updateSlot(idx, 'firstName', e.target.value)}
                                    placeholder="First"
                                    className="bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600 h-9 text-sm"
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Last Name</Label>
                                <Input
                                    value={slot.lastName}
                                    onChange={e => updateSlot(idx, 'lastName', e.target.value)}
                                    placeholder="Last"
                                    className="bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600 h-9 text-sm"
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-neutral-800">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-500 hover:text-white h-10 px-4 rounded-xl" onClick={onBack}>
                    Back
                </Button>
                <Button
                    onClick={handleConfirm}
                    className="ml-auto bg-emerald-600 hover:bg-emerald-700 text-white font-black h-10 px-5 rounded-xl shadow-lg shadow-emerald-600/20"
                >
                    {isFree ? 'Continue to Confirmation' : 'Continue to Payment'}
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
    sections?: SeatingSection[]
    /** Pre-built ticket selections from sequential seat picking (v2) */
    ticketSelections?: SeatTicketSelection[]
    faqs?: { question: string; answer: string; icon?: string | null }[]
    refundable?: boolean
    onCancel: () => void
    onSuccess: (orderId: string) => void
}

export default function CheckoutForm({
    selectedSeats,
    total,
    lockToken,
    isFree = false,
    hasGateway = true,
    sections = [],
    ticketSelections: incomingTicketSelections = [],
    faqs = [],
    refundable,
    onCancel,
    onSuccess,
}: CheckoutFormProps) {
    const { data: session } = authClient.useSession()
    const [step, setStep] = useState<'contact' | 'attendees' | 'otp' | 'stripe'>('contact')
    const [termsOpen, setTermsOpen] = useState(false)
    const [termsAccepted, setTermsAccepted] = useState(false)
    const [otpData, setOtpData] = useState<{ otpId: string; expiresAt: string } | null>(null)
    const [stripeData, setStripeData] = useState<{ clientSecret: string; orderId: string; publishableKey: string } | null>(null)
    const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null)
    const [resendLoading, setResendLoading] = useState(false)
    const [statusConfig, setStatusConfig] = useState<any>({ open: false })
    const [showCancelConfirm, setShowCancelConfirm] = useState(false)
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

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ContactData>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            firstName: session?.user?.name ? session.user.name.split(' ')[0] : '',
            lastName: session?.user?.name ? session.user.name.split(' ').slice(1).join(' ') : '',
            email: session?.user?.email || '',
        },
    })

    const proceedAfterContact = async (data: ContactData) => {
        contactRef.current = data
        // Count total people across all ticket selections
        const totalPeople = incomingTicketSelections.length > 0
            ? incomingTicketSelections.reduce((s, sel) => s + sel.quantity, 0)
            : selectedSeats.length
        // Compute adjusted total from incoming selections if provided
        const checkoutTotal = incomingTicketSelections.length > 0
            ? incomingTicketSelections.reduce((s, sel) => s + sel.price * sel.quantity, 0)
            : total
        setAdjustedTotal(checkoutTotal)
        if (totalPeople > 1) {
            setStep('attendees')
            return
        }
        await submitCheckout(data, incomingTicketSelections, checkoutTotal)
    }

    const handleAttendeesConfirm = async (finalSelections: SeatTicketSelection[]) => {
        await submitCheckout(contactRef.current!, finalSelections, adjustedTotal)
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
                        name: `${data.firstName} ${data.lastName}`.trim(),
                        email: data.email,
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

    if (step === 'attendees') {
        return (
            <>
                <AttendeesStep
                    selectedSeats={selectedSeats}
                    ticketSelections={incomingTicketSelections}
                    sections={sections}
                    contactFirstName={contactRef.current?.firstName || ''}
                    contactLastName={contactRef.current?.lastName || ''}
                    isFree={isFree}
                    adjustedTotal={adjustedTotal}
                    onConfirm={handleAttendeesConfirm}
                    onBack={() => setStep('contact')}
                />
                <StatusDialog open={statusConfig.open} onOpenChange={(o: boolean) => setStatusConfig((p: any) => ({ ...p, open: o }))} {...statusConfig} />
            </>
        )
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
                {selectedSeats.length > 1 && (
                    <div className="flex items-center gap-3 p-3 bg-neutral-800/50 border border-neutral-700 rounded-xl">
                        <Users size={14} className="text-emerald-400 flex-shrink-0" />
                        <p className="text-xs text-gray-400">Next step: add details for each attendee.</p>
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
                    <Button type="submit" disabled={isSubmitting || (!isFree && !hasGateway) || !termsAccepted}>
                        {isSubmitting
                            ? <><Loader2 className="animate-spin w-4 h-4 mr-2" />Please wait...</>
                            : selectedSeats.length > 1
                                ? 'Next: Attendee Details'
                                : isFree ? 'Send Confirmation Code' : 'Continue to Payment'
                        }
                    </Button>
                </div>
            </form>
            <StatusDialog open={statusConfig.open} onOpenChange={(o: boolean) => setStatusConfig((p: any) => ({ ...p, open: o }))} {...statusConfig} />
            <StatusDialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm} type="confirm" title="Cancel Checkout?" description="Are you sure? The seats you have selected will be released." cancelLabel="Yes, Release Seats" confirmLabel="Keep Seats" onConfirm={() => setShowCancelConfirm(false)} onCancelClick={onCancel} />
            <TermsAndConditionsModal open={termsOpen} onClose={() => setTermsOpen(false)} faqs={faqs} refundable={refundable} />
        </>
    )
}
