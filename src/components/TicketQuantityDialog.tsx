import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import React from 'react';

export interface TicketQuantityDialogProps {
    isOpen: boolean;
    onSelectQuantity: (qty: number) => void;
    initialQuantity: number;
}

export default function TicketQuantityDialog({ isOpen, onSelectQuantity, initialQuantity }: TicketQuantityDialogProps) {
    const [showExtended, setShowExtended] = useState(false);

    // Reset or set extended view when dialog opens
    useEffect(() => {
        if (isOpen) {
            setShowExtended(initialQuantity >= 10);
        } else {
            setShowExtended(false);
        }
    }, [isOpen, initialQuantity]);

    const handleSelect = (qty: number) => {
        onSelectQuantity(qty);
    };

    const renderBlocks = (start: number, end: number) => {
        return Array.from({ length: end - start + 1 }).map((_, i) => {
            const num = start + i;
            const isSelected = num === initialQuantity;

            return (
                <button
                    key={num}
                    onClick={() => handleSelect(num)}
                    className={cn(
                        "h-16 w-16 sm:h-20 sm:w-20 rounded-2xl flex items-center justify-center transition-all duration-300 transform",
                        isSelected
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-400 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                            : "bg-neutral-900 border border-neutral-800 hover:border-emerald-500/50 hover:bg-emerald-500/10 text-white hover:text-emerald-400 hover:scale-110",
                        "text-2xl sm:text-3xl font-black focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    )}
                >
                    {num}
                </button>
            );
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={() => { }}>
            <DialogContent
                // @ts-ignore
                hideCloseButton={true}
                className="w-[95vw] sm:max-w-xl bg-black border-neutral-800 p-8 shadow-2xl"
            >
                <DialogHeader className="mb-8 text-center">
                    <DialogTitle className="text-3xl font-black tracking-tighter uppercase italic bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent inline-block mx-auto mb-2">
                        How Many Tickets?
                    </DialogTitle>
                    <DialogDescription className="text-gray-400 text-sm font-medium tracking-wide">
                        Please select the number of seats you'd like to reserve.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center gap-6">
                    {/* Primary Grid 1-9 */}
                    <div className="grid grid-cols-3 gap-3 sm:gap-4 w-fit mx-auto">
                        {renderBlocks(1, 9)}
                    </div>

                    {/* Extended Options Toggle */}
                    {!showExtended ? (
                        <div className="w-full flex justify-center mt-2">
                            <Button
                                variant="ghost"
                                onClick={() => setShowExtended(true)}
                                className="h-12 w-full max-w-[200px] rounded-xl text-xs font-black tracking-widest uppercase text-gray-500 hover:text-white hover:bg-white/5"
                            >
                                10+ Tickets
                            </Button>
                        </div>
                    ) : (
                        <div className="w-full animate-in fade-in slide-in-from-top-4 duration-300">
                            <div className="w-full h-px bg-neutral-800 my-4" />
                            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 sm:gap-4 w-fit mx-auto">
                                {renderBlocks(10, 20)}
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
