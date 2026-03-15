"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const Accordion = AccordionPrimitive.Root;

const AccordionItem = React.forwardRef(function AccordionItem({ className, ...props }, ref) {
    return (
        <AccordionPrimitive.Item
            ref={ref}
            className={cn("rounded-2xl bg-neutral-900/40 border border-neutral-800 hover:border-neutral-700 transition-colors", className)}
            {...props}
        />
    );
});
AccordionItem.displayName = "AccordionItem";

const AccordionTrigger = React.forwardRef(function AccordionTrigger({ className, children, ...props }, ref) {
    return (
        <AccordionPrimitive.Header className="flex">
            <AccordionPrimitive.Trigger
                ref={ref}
                className={cn(
                    "flex flex-1 items-center justify-between w-full px-6 py-5 font-black text-white text-left cursor-pointer transition-all [&[data-state=open]>svg]:rotate-180",
                    className
                )}
                {...props}
            >
                {children}
                <ChevronDown size={18} className="text-gray-500 transition-transform duration-300 shrink-0 ml-4" />
            </AccordionPrimitive.Trigger>
        </AccordionPrimitive.Header>
    );
});
AccordionTrigger.displayName = "AccordionTrigger";

const AccordionContent = React.forwardRef(function AccordionContent({ className, children, ...props }, ref) {
    return (
        <AccordionPrimitive.Content
            ref={ref}
            className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
            {...props}
        >
            <div className={cn("px-6 pb-5 text-gray-400 text-sm leading-relaxed", className)}>
                {children}
            </div>
        </AccordionPrimitive.Content>
    );
});
AccordionContent.displayName = "AccordionContent";

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
