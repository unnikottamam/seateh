"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { HelpCircle, ShieldCheck, ShieldOff } from "lucide-react"
import { cn } from "@/lib/utils"

interface Faq {
    question: string
    answer: string
    icon?: string | null
}

interface Props {
    open: boolean
    onClose: () => void
    faqs?: Faq[]
    refundable?: boolean
}

export default function TermsAndConditionsModal({ open, onClose, faqs = [], refundable }: Props) {
    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
            <DialogContent
                onOpenChange={(o) => { if (!o) onClose() }}
                className="max-w-3xl w-full border-neutral-800 bg-neutral-950 p-0 overflow-hidden"
            >
                <DialogHeader className="px-8 pt-8 pb-4 border-b border-neutral-800">
                    <DialogTitle className="text-xl font-black text-white tracking-tight">
                        Terms & Conditions
                    </DialogTitle>
                    <p className="text-sm text-gray-500 mt-1">Please read before completing your order.</p>
                </DialogHeader>

                <div className="overflow-y-auto max-h-[65vh]">
                    <div className="px-8 py-6 space-y-8">

                        {/* ── Refund + FAQ cards (combined list) ─────────────── */}
                        {(refundable !== undefined || faqs.length > 0) && (
                            <section className="space-y-3">
                                {refundable !== undefined && (
                                    <div className={cn(
                                        "group rounded-2xl border p-5 transition-all duration-200",
                                        refundable
                                            ? "border-emerald-500/15 bg-gradient-to-br from-emerald-500/[0.06] to-transparent"
                                            : "border-neutral-800 bg-neutral-900/40"
                                    )}>
                                        <div className="flex items-start gap-3">
                                            <div className={cn(
                                                "shrink-0 w-8 h-8 rounded-xl border flex items-center justify-center mt-0.5",
                                                refundable
                                                    ? "bg-emerald-500/15 border-emerald-500/20"
                                                    : "bg-neutral-800 border-neutral-700"
                                            )}>
                                                {refundable
                                                    ? <ShieldCheck size={14} className="text-emerald-400" />
                                                    : <ShieldOff size={14} className="text-gray-500" />
                                                }
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-black uppercase tracking-[0.15em] text-white mb-1.5 leading-tight">
                                                    {refundable ? "Refundable Tickets" : "Non-refundable Tickets"}
                                                </p>
                                                <p className="text-sm text-gray-400 leading-relaxed">
                                                    {refundable
                                                        ? "Refunds are available up to 24 hours before the event starts. Contact the organizer to request a refund."
                                                        : "All sales are final. No refunds or exchanges are available for this event."}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {faqs.map((faq, i) => (
                                    <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
                                        <div className="flex items-start gap-3">
                                            <div className="shrink-0 w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mt-0.5">
                                                <HelpCircle size={13} className="text-emerald-400" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-white mb-1">{faq.question}</p>
                                                <p className="text-sm text-gray-400 leading-relaxed">{faq.answer}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </section>
                        )}

                        {/* ── Terms & Conditions ─────────────────────────────── */}
                        <section>
                            <div className="space-y-5 text-sm text-gray-400 leading-relaxed">

                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-white mb-2">1. Ticket Purchase & Use</p>
                                    <ul className="space-y-1 list-disc pl-5">
                                        <li>All ticket sales are final unless a refund policy is explicitly stated by the organizer.</li>
                                        <li>Tickets are non-transferable unless expressly permitted by the organizer.</li>
                                        <li>Tickets must be presented at the venue entrance for admission. Lost or stolen tickets cannot be replaced.</li>
                                        <li>Each ticket is valid for single-entry only and becomes void upon use.</li>
                                    </ul>
                                </div>

                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-white mb-2">2. Entry & Conduct</p>
                                    <ul className="space-y-1 list-disc pl-5">
                                        <li>The event organizer reserves the right to refuse entry or remove any attendee who displays disruptive or unsafe behaviour.</li>
                                        <li>Attendees must comply with all venue rules, policies, and applicable laws.</li>
                                        <li>The organizer may require valid ID matching the name on the ticket at entry.</li>
                                    </ul>
                                </div>

                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-white mb-2">3. Event Changes & Cancellations</p>
                                    <ul className="space-y-1 list-disc pl-5">
                                        <li>The organizer reserves the right to change event details (time, venue, performers, programme) without prior notice.</li>
                                        <li>In the event of cancellation by the organizer, refunds will be issued in accordance with the event's stated refund policy.</li>
                                        <li>No refund or compensation will be given for partial attendance or if an attendee chooses not to attend.</li>
                                    </ul>
                                </div>

                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-white mb-2">4. Liability</p>
                                    <ul className="space-y-1 list-disc pl-5">
                                        <li>The organizer is not liable for personal injury, loss, or damage to property sustained at or in connection with the event, except as required by applicable law.</li>
                                        <li>Attendance at the event is at the attendee's own risk.</li>
                                    </ul>
                                </div>

                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-white mb-2">5. Privacy</p>
                                    <ul className="space-y-1 list-disc pl-5">
                                        <li>Personal information collected during ticket purchase is used solely for event administration, ticketing, and related communications.</li>
                                        <li>By purchasing a ticket, you consent to receiving event-related communications from the organizer.</li>
                                        <li>Your data will not be shared with third parties except as necessary to process your order (e.g. payment providers).</li>
                                    </ul>
                                </div>

                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-white mb-2">6. Agreement</p>
                                    <p>By ticking the consent checkbox and completing your purchase, you confirm that you have read, understood, and agree to these Terms &amp; Conditions in full.</p>
                                </div>

                            </div>
                        </section>

                    </div>
                </div>

                <div className="px-8 py-5 border-t border-neutral-800 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black transition-colors"
                    >
                        Got it
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
