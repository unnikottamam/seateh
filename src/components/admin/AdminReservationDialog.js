"use client"

import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { NumericInput } from "@/components/ui/NumericInput";
import { StatusDialog } from "@/components/ui/StatusDialog";

export default function AdminReservationDialog({ open, onOpenChange, selectedSeats, total, eventId, onSuccess }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [amountPaid, setAmountPaid] = useState(total);
    const [loading, setLoading] = useState(false);
    const [statusConfig, setStatusConfig] = useState({ open: false, type: "error", title: "", description: "" });

    // Ensure the default amount updates if the seats change
    useState(() => {
        setAmountPaid(total);
    }, [total]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setStatusConfig({
                open: true,
                type: "error",
                title: "Name Required",
                description: "Please enter the patron's name before confirming the reservation."
            });
            return;
        }
        setLoading(true);

        try {
            const res = await fetch('/api/admin/seats/reserve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventId,
                    seatIds: selectedSeats.map(s => s.id),
                    customerName: name || "Manual Reservation",
                    customerEmail: email || null,
                    amountPaid: Number(amountPaid)
                })
            });

            if (!res.ok) {
                const err = await res.json();
                setStatusConfig({
                    open: true,
                    type: "error",
                    title: "Reservation Failed",
                    description: err.error || "Failed to reserve seats. They may have been booked by someone else."
                });
                return;
            }

            setStatusConfig({
                open: true,
                type: "success",
                title: "Reservation Complete",
                description: `Successfully reserved ${selectedSeats.length} seats.`,
                onConfirm: () => {
                    setStatusConfig({ open: false });
                    setName("");
                    setEmail("");
                    setAmountPaid(0);
                    onSuccess();
                }
            });

        } catch (error) {
            console.error(error);
            setStatusConfig({
                open: true,
                type: "error",
                title: "Error",
                description: "An unexpected error occurred."
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent onOpenChange={onOpenChange} className="sm:max-w-[500px] w-[95vw] bg-neutral-950 border-neutral-800 p-8 shadow-2xl">
                    <DialogHeader className="mb-6">
                        <DialogTitle className="text-2xl font-black tracking-tight text-white italic">MANUAL RESERVATION</DialogTitle>
                        <DialogDescription className="text-gray-500 font-medium uppercase tracking-widest text-[10px]">
                            Reserving {selectedSeats.length} seats (Standard Retail: ${total})
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-3">
                            <Label htmlFor="customerName" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Patron Name <span className="text-red-400">*</span></Label>
                            <Input
                                id="customerName"
                                placeholder="e.g. John Doe (required)"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                className="h-12 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-emerald-500/20 font-medium"
                            />
                        </div>

                        <div className="space-y-3">
                            <Label htmlFor="customerEmail" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Patron Email (Optional)</Label>
                            <Input
                                id="customerEmail"
                                type="email"
                                placeholder="e.g. john@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="h-12 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-emerald-500/20 font-medium"
                            />
                        </div>

                        <div className="space-y-3">
                            <Label htmlFor="amountPaid" className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none">Override Amount Paid ($)</Label>
                            <NumericInput
                                value={amountPaid}
                                onChange={setAmountPaid}
                                min={0}
                                className="h-12 !bg-neutral-900"
                            />
                            <p className="text-[10px] text-gray-500 uppercase tracking-tighter">Enter 0 for a comped ticket.</p>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-neutral-900">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                                className="h-12 px-8 rounded-2xl hover:bg-neutral-900 text-gray-400 hover:text-white font-black uppercase tracking-widest text-xs transition-colors"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={loading}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20"
                            >
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Confirm Reservation"}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <StatusDialog
                open={statusConfig.open}
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </>
    );
}
