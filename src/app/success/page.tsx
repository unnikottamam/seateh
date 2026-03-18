import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { Check } from "lucide-react"
import React from 'react';

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
    const { orderId } = await searchParams;

    if (!orderId) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground p-4">
                <h1 className="text-2xl font-bold text-destructive mb-4">Invalid Order</h1>
                <Link href="/" className={buttonVariants({ variant: "outline" })}>Return to Map</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
            <Card className="w-full max-w-md bg-neutral-900 border-neutral-800 text-white">
                <CardHeader className="text-center">
                    <div className="mx-auto w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                        <Check className="text-green-500" />
                    </div>
                    <CardTitle className="text-2xl text-green-500">Order Confirmed!</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <p className="text-center text-gray-400">Thank you for your purchase.</p>

                    <div className="bg-neutral-800 p-6 rounded-lg border border-neutral-700 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500"></div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Ticket Details</h3>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-gray-400">Order ID</span>
                            <span className="font-mono text-xs text-gray-500">{orderId}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-400">Status</span>
                            <span className="bg-green-500/20 text-green-400 px-2 py-0.5 rounded text-xs font-bold border border-green-500/30">PAID</span>
                        </div>
                    </div>

                    <div className="text-center">
                        <Link href="/" className={buttonVariants({ className: "w-full" })}>
                            Book More Seats
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
