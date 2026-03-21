"use client"

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { type Seat } from "@/hooks/useRealtimeSeats";

const reservationSchema = z.object({
    attendeeName: z.string().min(2, "Name must be at least 2 characters"),
    attendeeEmail: z.string().email("Invalid email address"),
    notes: z.string().optional(),
});

type ReservationFormValues = z.infer<typeof reservationSchema>;

interface Reservation {
    id: string
    attendeeName: string
    attendeeEmail: string
    notes?: string
    seatId: string
    seat: Seat
}

export interface AdminReservationDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    reservation?: Reservation | null
    selectedSeats?: Seat[]
    eventId: string
    onSuccess: () => void
}

export default function AdminReservationDialog({ 
    open, 
    onOpenChange, 
    reservation, 
    selectedSeats = [], 
    eventId, 
    onSuccess 
}: AdminReservationDialogProps) {
    const isEdit = !!reservation;

    // Status Dialog State
    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
    }>({ open: false, type: "error", title: "", description: "" });

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ReservationFormValues>({
        resolver: zodResolver(reservationSchema),
    });

    useEffect(() => {
        if (open) {
            if (reservation) {
                reset({
                    attendeeName: reservation.attendeeName,
                    attendeeEmail: reservation.attendeeEmail,
                    notes: reservation.notes || "",
                });
            } else {
                reset({ attendeeName: "", attendeeEmail: "", notes: "" });
            }
        }
    }, [open, reservation, reset]);

    const onSubmit = async (data: ReservationFormValues) => {
        try {
            const url = isEdit ? `/api/reservations/${reservation?.id}` : `/api/admin/seats/reserve`;
            const method = isEdit ? 'PUT' : 'POST';

            const payload = isEdit 
                ? data 
                : { 
                    customerName: data.attendeeName,
                    customerEmail: data.attendeeEmail,
                    seatIds: selectedSeats.map(s => s.id),
                    eventId,
                    amountPaid: 0 
                };

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                onSuccess();
                onOpenChange(false);
            } else {
                const err = await res.json();
                setStatusConfig({
                    open: true,
                    type: "error",
                    title: "Action Failed",
                    description: err.error || 'Failed to process reservation.'
                });
            }
        } catch (error) {
            console.error(error);
            setStatusConfig({
                open: true,
                type: "error",
                title: "Error",
                description: 'An unexpected error occurred.'
            });
        }
    };

    const targetSeats = reservation && reservation.seat ? [reservation.seat] : selectedSeats;

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent onOpenChange={onOpenChange} className="sm:max-w-[480px] p-0 overflow-hidden border-neutral-800 bg-neutral-950">
                    <DialogHeader className="p-6 pb-0 pr-12">
                        <DialogTitle className="text-2xl font-bold text-white">
                            {isEdit ? 'Edit Reservation' : 'Manual Reservation'}
                        </DialogTitle>
                        {targetSeats.length > 0 && (
                            <p className="text-sm text-emerald-400 font-bold mt-1 uppercase tracking-tight">
                                {targetSeats.length === 1 
                                    ? `Seat: ${targetSeats[0].level || 'Main'} — Row ${targetSeats[0].row}, Col ${targetSeats[0].col}`
                                    : `${targetSeats.length} Seats Selected`}
                            </p>
                        )}
                    </DialogHeader>

                    <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="attendeeName" className="text-xs font-black uppercase tracking-widest text-gray-500 ml-1">Attendee Name</Label>
                                <Input
                                    id="attendeeName"
                                    placeholder="John Doe"
                                    className="h-12 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 font-bold"
                                    {...register("attendeeName")}
                                />
                                {errors.attendeeName && <p className="text-red-500 text-xs mt-1 ml-1 font-bold">{errors.attendeeName.message}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="attendeeEmail" className="text-xs font-black uppercase tracking-widest text-gray-500 ml-1">Attendee Email</Label>
                                <Input
                                    id="attendeeEmail"
                                    type="email"
                                    placeholder="john@example.com"
                                    className="h-12 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-2 focus:ring-emerald-500/20 font-bold"
                                    {...register("attendeeEmail")}
                                />
                                {errors.attendeeEmail && <p className="text-red-500 text-xs mt-1 ml-1 font-bold">{errors.attendeeEmail.message}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="notes" className="text-xs font-black uppercase tracking-widest text-gray-500 ml-1">Notes (Optional)</Label>
                                <textarea
                                    id="notes"
                                    rows={3}
                                    placeholder="VIP guest / special accessibility needs"
                                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-sm text-white focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all resize-none"
                                    {...register("notes")}
                                />
                            </div>
                        </div>

                        <DialogFooter className="pt-4 border-t border-neutral-800">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                                className="h-12 px-6 rounded-xl hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors font-bold"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="h-12 px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-lg shadow-emerald-600/20"
                            >
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {isEdit ? 'Update Details' : 'Confirm Reservation'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </>
    );
}
