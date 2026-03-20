import React from 'react';

interface Section {
    name: string;
    price: number;
    color: string;
}

interface TicketTypesPricingProps {
    sections: Section[];
    showLegend?: boolean;
}

export default function TicketTypesPricing({ sections, showLegend = true }: TicketTypesPricingProps) {
    return (
        <div className="w-full space-y-4">
            <h4 className="text-[10px] font-black tracking-[0.2em] text-gray-500 uppercase">TICKET TYPES & PRICING</h4>
            <div className="grid grid-cols-2 gap-4 p-5 bg-neutral-900/40 border border-neutral-800/60 rounded-2xl backdrop-blur-md">
                {sections?.map((section) => (
                    <div key={section.name} className="flex items-center gap-2.5 group cursor-default">
                        <div
                            className="w-3.5 h-3.5 rounded-md group-hover:scale-110 transition-transform shadow-sm"
                            style={{ backgroundColor: section.color }}
                        ></div>
                        <span className="text-[11px] font-black uppercase tracking-tight text-gray-400">
                            {section.name} <span className="ml-1 text-emerald-400 opacity-90">${section.price}</span>
                        </span>
                    </div>
                ))}
                {showLegend && (
                    <>
                        <div className="flex items-center gap-2.5">
                            <div className="w-3.5 h-3.5 rounded-md bg-white shadow-[0_0_8px_rgba(255,255,255,0.4)]"></div>
                            <span className="text-[11px] font-black uppercase tracking-tight text-white">SELECTED</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <div className="w-3.5 h-3.5 rounded-md bg-neutral-900 border border-neutral-800/50 opacity-60"></div>
                            <span className="text-[11px] font-black uppercase tracking-tight text-neutral-500/80">OCCUPIED</span>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
