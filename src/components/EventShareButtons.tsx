"use client";

import { useState } from "react";
import { Link2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
    url: string;
    title: string;
    type?: 'event' | 'page';
}

const PLATFORMS = [
    {
        key: "facebook",
        label: "Facebook",
        color: "hover:bg-[#1877F2]/15 hover:border-[#1877F2]/40 hover:text-[#1877F2]",
        dot: "bg-[#1877F2]",
        href: (url: string) =>
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
        icon: (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.884v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
            </svg>
        ),
    },
    {
        key: "x",
        label: "X",
        color: "hover:bg-white/10 hover:border-white/30 hover:text-white",
        dot: "bg-white",
        href: (url: string, title: string) =>
            `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
        icon: (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
        ),
    },
    {
        key: "linkedin",
        label: "LinkedIn",
        color: "hover:bg-[#0A66C2]/15 hover:border-[#0A66C2]/40 hover:text-[#0A66C2]",
        dot: "bg-[#0A66C2]",
        href: (url: string) =>
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
        icon: (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
        ),
    },
    {
        key: "whatsapp",
        label: "WhatsApp",
        color: "hover:bg-[#25D366]/15 hover:border-[#25D366]/40 hover:text-[#25D366]",
        dot: "bg-[#25D366]",
        href: (url: string, title: string) =>
            `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`,
        icon: (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
        ),
    },
] as const;

export default function EventShareButtons({ url, title, type = 'event' }: Props) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const handleShare = (platform: typeof PLATFORMS[number]) => {
        window.open(
            platform.href(url, title),
            "_blank",
            "noopener,noreferrer,width=600,height=600"
        );
    };

    return (
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-5">
            <div className="flex items-center gap-3 mb-4">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-500">
                    {type === 'event' ? 'Share this Event' : 'Share this Page'}
                </span>
                <div className="flex-1 h-px bg-white/5" />
            </div>

            <div className="flex flex-wrap gap-2">
                {PLATFORMS.map((platform) => (
                    <button
                        key={platform.key}
                        type="button"
                        onClick={() => handleShare(platform)}
                        className={cn(
                            "flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/8 bg-white/[0.03] text-gray-400 text-xs font-bold transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]",
                            platform.color,
                        )}
                    >
                        <span className="shrink-0">{platform.icon}</span>
                        <span>{platform.label}</span>
                    </button>
                ))}

                {/* Copy link */}
                <button
                    type="button"
                    onClick={handleCopy}
                    className={cn(
                        "flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/8 bg-white/[0.03] text-gray-400 text-xs font-bold transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]",
                        "hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-400",
                    )}
                >
                    {copied ? <Check size={16} /> : <Link2 size={16} />}
                    <span>{copied ? "Copied!" : "Copy link"}</span>
                </button>
            </div>
        </div>
    );
}
