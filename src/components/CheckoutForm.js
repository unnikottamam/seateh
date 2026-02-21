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

const checkoutSchema = z.object({
    name: z.string().min(2, "Name is required"),
    email: z.email("Invalid email"),
});

export default function CheckoutForm({ selectedSeats, total, lockToken, onCancel, onSuccess }) {
    const { data: session } = useSession();
    const [statusConfig, setStatusConfig] = useState({ open: false, type: "info", title: "", description: "" });
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
        resolver: zodResolver(checkoutSchema),
        defaultValues: {
            name: session?.user?.name || "",
            email: session?.user?.email || "",
        }
    });

    const onSubmit = async (data) => {
        try {
            const res = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                    seats: selectedSeats,
                    lockToken,
                }),
            });

            const result = await res.json();

            if (result.url) {
                window.location.href = result.url;
            } else {
                // Mock success
                if (onSuccess) {
                    onSuccess();
                } else {
                    setStatusConfig({
                        open: true,
                        type: "success",
                        title: "Payment Successful",
                        description: "Your payment has been simulated successfully! Tickets will be sent to your email."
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

    return (
        <>
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 py-4">
                <div className="grid gap-2 text-left">
                    <Label htmlFor="name" className="text-gray-300">Full Name</Label>
                    <Input
                        id="name"
                        placeholder="John Doe"
                        {...register("name")}
                        className={cn(
                            "bg-neutral-900 border-neutral-800 text-white placeholder:text-gray-600",
                            errors.name && "border-red-500"
                        )}
                    />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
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
                        {isSubmitting ? 'Processing...' : `Pay $${total}`}
                    </Button>
                </div>
            </form>

            <StatusDialog
                open={statusConfig.open}
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                hideCloseButton={statusConfig.type === "success"}
                {...statusConfig}
            />

            <StatusDialog
                open={showCancelConfirm}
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
