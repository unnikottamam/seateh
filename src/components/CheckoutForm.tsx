import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { StatusDialog } from "@/components/ui/StatusDialog"
import { useState } from "react"
import { seatService } from "@/lib/seatService";
import React from 'react';

import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Seat } from "@/hooks/useRealtimeSeats";

// Load Stripe outside components to avoid recreating it
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
    : null;

const checkoutSchema = z.object({
    firstName: z.string().min(2, "First Name is required"),
    lastName: z.string().min(2, "Last Name is required"),
    email: z.string().email("Invalid email"),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

interface StripePaymentFormProps {
    total: number;
    onCancel: () => void;
    onSuccess: (orderId: string) => void;
    orderId: string;
}

function StripePaymentForm({ total, onCancel, onSuccess, orderId }: StripePaymentFormProps) {
    const stripe = useStripe();
    const elements = useElements();
    const [isProcessing, setIsProcessing] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!stripe || !elements) return;

        setIsProcessing(true);
        setMessage(null);

        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            redirect: 'if_required',
        });

        if (error) {
            setMessage(error.message || "An unexpected error occurred.");
            setIsProcessing(false);
        } else if (paymentIntent && paymentIntent.status === 'succeeded') {
            onSuccess(orderId);
        } else {
            setMessage("An unexpected error occurred.");
            setIsProcessing(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <PaymentElement />
            {message && <p className="text-red-500 text-sm">{message}</p>}
            <div className="flex justify-end gap-3 mt-4">
                <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors" onClick={onCancel} disabled={isProcessing}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isProcessing || !stripe || !elements} className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20">
                    {isProcessing ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null}
                    {isProcessing ? 'Processing Payment...' : `Pay $${total}`}
                </Button>
            </div>
        </form>
    );
}

export interface CheckoutFormProps {
    selectedSeats: Seat[];
    total: number;
    lockToken: string | null;
    onCancel: () => void;
    onSuccess: (orderId: string) => void;
}

export default function CheckoutForm({ selectedSeats, total, lockToken, onCancel, onSuccess }: CheckoutFormProps) {
    const { data: session } = useSession();
    const [statusConfig, setStatusConfig] = useState<any>({ open: false, type: "info", title: "", description: "" });
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [stripeData, setStripeData] = useState<any>(null);

    // Attempt to split session name into first and last if it exists
    const defaultFirstName = session?.user?.name ? session.user.name.split(" ")[0] : "";
    const defaultLastName = session?.user?.name ? session.user.name.split(" ").slice(1).join(" ") : "";

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CheckoutFormData>({
        resolver: zodResolver(checkoutSchema),
        defaultValues: {
            firstName: defaultFirstName,
            lastName: defaultLastName,
            email: session?.user?.email || "",
        }
    });

    const onSubmit = async (data: CheckoutFormData) => {
        try {
            const result = await seatService.processCheckout({
                name: `${data.firstName} ${data.lastName}`.trim(),
                email: data.email,
                seats: selectedSeats,
                lockToken,
            });

            if (result.clientSecret) {
                setStripeData(result);
            } else if (result.url) {
                window.location.href = result.url;
            } else {
                // Mock success
                if (onSuccess) {
                    onSuccess(result.orderId);
                } else {
                    setStatusConfig({
                        open: true,
                        type: "success",
                        title: "Payment Successful",
                        description: "Your payment has been simulated successfully! Tickets will be sent to your email.",
                        action: (
                            <a
                                href={`/api/orders/${result.orderId}/ticket`}
                                target="_blank"
                                className="h-11 w-full flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-600/20 transition-all font-sans text-sm"
                            >
                                Download Ticket PDF
                            </a>
                        )
                    });
                }
            }
        } catch (err) {
            console.error(err);
            setStatusConfig({
                open: true,
                type: "error",
                title: "Checkout Failed",
                description: "An unexpected error occurred during the checkout process. Please try again."
            });
        }
    };

    const handleStripeSuccess = () => {
        if (onSuccess) {
            onSuccess(stripeData?.orderId);
        } else {
            setStatusConfig({
                open: true,
                type: "success",
                title: "Payment Successful",
                description: "Your payment was processed successfully! Tickets will be sent to your email.",
                action: (
                    <a
                        href={`/api/orders/${stripeData?.orderId}/ticket`}
                        target="_blank"
                        className="h-11 w-full flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-600/20 transition-all font-sans text-sm"
                    >
                        Download Ticket PDF
                    </a>
                )
            });
        }
    };

    return (
        <>
            {!stripeData?.clientSecret ? (
                <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 py-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="grid gap-2 text-left">
                            <Label htmlFor="firstName" className="text-gray-300">First Name</Label>
                            <Input
                                id="firstName"
                                placeholder="John"
                                {...register("firstName")}
                                className={cn(
                                    "bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600",
                                    errors.firstName && "border-red-500"
                                )}
                            />
                            {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>}
                        </div>
                        <div className="grid gap-2 text-left">
                            <Label htmlFor="lastName" className="text-gray-300">Last Name</Label>
                            <Input
                                id="lastName"
                                placeholder="Doe"
                                {...register("lastName")}
                                className={cn(
                                    "bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600",
                                    errors.lastName && "border-red-500"
                                )}
                            />
                            {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName.message}</p>}
                        </div>
                    </div>
                    <div className="grid gap-2 text-left">
                        <Label htmlFor="email" className="text-gray-300">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="john@example.com"
                            {...register("email")}
                            className={cn(
                                "bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600",
                                errors.email && "border-red-500"
                            )}
                        />
                        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                    </div>
                    <div className="flex justify-end gap-3 mt-4">
                        <Button type="button" variant="ghost" className="hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors" onClick={() => setShowCancelConfirm(true)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20">
                            {isSubmitting ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null}
                            {isSubmitting ? 'Continuing...' : `Continue to Payment`}
                        </Button>
                    </div>
                </form>
            ) : (
                stripePromise && (
                    <Elements stripe={stripePromise} options={{ clientSecret: stripeData.clientSecret, appearance: { theme: 'night' } }}>
                        <StripePaymentForm
                            total={total}
                            orderId={stripeData.orderId}
                            onCancel={() => setShowCancelConfirm(true)}
                            onSuccess={handleStripeSuccess}
                        />
                    </Elements>
                )
            )}

            <StatusDialog
                open={statusConfig.open}
                // @ts-ignore
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                hideCloseButton={statusConfig.type === "success"}
                {...statusConfig}
            />

            <StatusDialog
                open={showCancelConfirm}
                // @ts-ignore
                onOpenChange={setShowCancelConfirm}
                type="confirm"
                title="Cancel Checkout?"
                description="Are you sure you want to cancel? The seats you have selected will be released and become available to other fans."
                cancelLabel="Yes, Release Seats"
                confirmLabel="Keep Seats"
                onConfirm={() => setShowCancelConfirm(false)}
                onCancelClick={onCancel}
            />
        </>
    );
}
