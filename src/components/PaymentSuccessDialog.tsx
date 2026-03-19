"use client"

import React from 'react';
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle,
    DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Download, Calendar, MapPin, Ticket, Mail, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Seat } from "@/hooks/useRealtimeSeats";

interface PaymentSuccessDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    orderId: string;
    event: any;
    selectedSeats: Seat[];
    total: number;
}

export default function PaymentSuccessDialog({
    open,
    onOpenChange,
    orderId,
    event,
    selectedSeats,
    total
}: PaymentSuccessDialogProps) {
    React.useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [open]);

    if (!event) return null;

    const formatDate = (date: Date, timezone: string) => {
        return new Intl.DateTimeFormat('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            timeZone: timezone
        }).format(new Date(date));
    };

    const formatTime = (date: Date, timezone: string) => {
        return new Intl.DateTimeFormat('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: timezone
        }).format(new Date(date));
    };

    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const timezone = event.timezone;
    const isSameDay = startDate.toDateString() === endDate.toDateString();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent 
                className="sm:max-w-[550px] w-[95vw] max-h-[95vh] overflow-y-auto bg-neutral-950 border-neutral-800 p-0 shadow-2xl custom-scrollbar"
                hideCloseButton={true}
            >
                <div className="relative overflow-hidden pt-12 pb-8 px-8 flex flex-col items-center text-center">
                    {/* Background Glow */}
                    <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-emerald-500/20 to-transparent pointer-events-none" />
                    <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/10 blur-[80px] rounded-full pointer-events-none" />

                    {/* Success Icon */}
                    <div className="relative mb-6 animate-in zoom-in-50 duration-500">
                        <div className="absolute inset-0 bg-emerald-500/20 blur-2xl rounded-full animate-pulse" />
                        <CheckCircle2 className="w-20 h-20 text-emerald-500 relative z-10" />
                    </div>

                    <DialogHeader className="mb-8 relative z-10">
                        <DialogTitle className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2 italic">
                            ORDER CONFIRMED!
                        </DialogTitle>
                        <DialogDescription className="text-gray-400 font-medium max-w-xs mx-auto leading-relaxed">
                            Your payment was successful. We've sent a confirmation email with your tickets to your inbox.
                        </DialogDescription>
                    </DialogHeader>

                    {/* Ticket Details Card */}
                    <div className="w-full bg-neutral-900/50 border border-white/5 rounded-3xl p-6 mb-8 text-left relative z-10 backdrop-blur-sm overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <Ticket size={80} className="rotate-12" />
                        </div>

                        <div className="space-y-5">
                            <div>
                                <h4 className="text-[10px] font-black tracking-[0.2em] text-emerald-500 uppercase mb-2">EVENT DETAILS</h4>
                                <h3 className="text-xl font-bold text-white mb-1">{event.name}</h3>
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                                        <Calendar size={14} className="text-gray-600" />
                                        <span>
                                            {formatDate(startDate, timezone)}
                                            {isSameDay ? ` @ ${formatTime(startDate, timezone)}` : ''}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                                        <MapPin size={14} className="text-gray-600" />
                                        <span>{event.location?.name || 'Venue'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-white/5 flex justify-between items-end">
                                <div>
                                    <h4 className="text-[10px] font-black tracking-[0.2em] text-emerald-500 uppercase mb-2">YOUR SEATS</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedSeats.map(seat => (
                                            <span key={seat.id} className="px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-white whitespace-nowrap">
                                                {seat.rowLabel || seat.row}{seat.col}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <h4 className="text-[10px] font-black tracking-[0.2em] text-emerald-500 uppercase mb-1">TOTAL</h4>
                                    <div className="text-2xl font-black text-white italic tracking-tighter">${total}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="w-full space-y-3 relative z-10">
                        <Button 
                            className="w-full h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-500/20 group"
                            onClick={() => window.open(`/api/orders/${orderId}/ticket`, '_blank')}
                        >
                            <Download className="w-4 h-4 mr-2 group-hover:-translate-y-0.5 transition-transform" />
                            Download Ticket PDF
                        </Button>
                        <Button 
                            variant="ghost" 
                            className="w-full h-12 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-all text-[11px] font-black uppercase tracking-widest group border border-transparent hover:border-white/5"
                            onClick={() => onOpenChange(false)}
                        >
                            Return to Seating Map
                            <ArrowRight className="w-3.5 h-3.5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </div>

                    {/* Email Notice */}
                    <div className="mt-8 flex items-center justify-center gap-2 text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                        <Mail size={12} />
                        Checking your spam folder? Just in case.
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
