"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

export const fadeUpVariants: Variants = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

export const fadeInVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.5 } },
};

export const slideLeftVariants: Variants = {
    hidden: { opacity: 0, x: -32 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.55, ease } },
};

export const slideRightVariants: Variants = {
    hidden: { opacity: 0, x: 32 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.55, ease } },
};

export const scaleInVariants: Variants = {
    hidden: { opacity: 0, scale: 0.96 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.55, ease } },
};

export const staggerContainerVariants: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
};

export const staggerItemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
};

const vp = { once: true, margin: "-60px" as const };

/* ─── Generic scroll-triggered wrapper ─── */
interface AnimateInProps {
    children: ReactNode;
    className?: string;
    variants?: Variants;
    delay?: number;
}

export function AnimateIn({
    children,
    className,
    variants = fadeUpVariants,
    delay = 0,
}: AnimateInProps) {
    const vis = (variants.visible as any) ?? {};
    return (
        <motion.div
            className={className}
            initial="hidden"
            whileInView="visible"
            viewport={vp}
            variants={{
                ...variants,
                visible: {
                    ...vis,
                    transition: { ...vis.transition, delay },
                },
            }}
        >
            {children}
        </motion.div>
    );
}

/* ─── Stagger container ─── */
interface StaggerInProps {
    children: ReactNode;
    className?: string;
    stagger?: number;
    delayStart?: number;
}

export function StaggerIn({
    children,
    className,
    stagger = 0.08,
    delayStart = 0,
}: StaggerInProps) {
    return (
        <motion.div
            className={className}
            initial="hidden"
            whileInView="visible"
            viewport={vp}
            variants={{
                hidden: {},
                visible: {
                    transition: { staggerChildren: stagger, delayChildren: delayStart },
                },
            }}
        >
            {children}
        </motion.div>
    );
}

/* ─── Stagger item (div) ─── */
export function StaggerItem({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <motion.div className={className} variants={staggerItemVariants}>
            {children}
        </motion.div>
    );
}

/* ─── Stagger item as <li> ─── */
export function StaggerLi({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <motion.li className={className} variants={staggerItemVariants}>
            {children}
        </motion.li>
    );
}
