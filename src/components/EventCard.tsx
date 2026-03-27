import Link from 'next/link';
import Image from 'next/image';
import { Calendar, MapPin, ArrowRight, Users } from 'lucide-react';
import { formatDate, formatTime, getDaysUntil, getDateParts } from '@/lib/eventUtils';

interface EventCardProps {
    href: string;
    event: {
        name: string;
        startDate: Date | string;
        timezone: string;
        location?: { name: string } | null;
        image?: string | null;
    };
    orgName?: string;
    dateFormat?: 'long' | 'short';
    ariaLabel?: string;
}

function cloudinaryThumb(url: string, width: number): string {
    if (!url || !url.includes('res.cloudinary.com')) return url;
    return url.replace('/upload/', `/upload/w_${width},c_fill,q_auto,f_auto/`);
}

export default function EventCard({ href, event, orgName, dateFormat = 'long', ariaLabel }: EventCardProps) {
    const daysUntil = getDaysUntil(event.startDate);
    const daysCount = Math.ceil((new Date(event.startDate).getTime() - Date.now()) / 86400000);
    const isUrgent = daysCount >= 0 && daysCount < 40;
    const { day, month, year } = getDateParts(event.startDate, event.timezone);
    const hasImage = !!event.image;

    const dateBlock = (mobile: boolean) => (
        <div className={`flex flex-col items-center justify-center gap-0 shrink-0 border-neutral-800/60 ${
            mobile
                ? 'flex-1 px-4 py-4 border-l'          // mobile: fills space to right of image
                : 'w-32 px-6 py-6 border-r'             // desktop: fixed width, right border
        }`}>
            <span className="text-4xl font-black text-white tabular-nums leading-none">{day}</span>
            <div className="text-center mt-1">
                <div className="text-[10px] font-black uppercase tracking-widest text-emerald-500">{month}</div>
                <div className="text-[10px] font-bold text-gray-500">{year}</div>
            </div>
        </div>
    );

    return (
        <Link href={href} className="group block" aria-label={ariaLabel}>
            <article className="relative flex flex-col lg:flex-row items-stretch bg-neutral-900/40 border border-neutral-800 rounded-2xl overflow-hidden transition-all duration-300 hover:border-emerald-500/40 hover:bg-neutral-900/70 hover:shadow-[0_0_40px_-10px_rgba(16,185,129,0.2)]">
                <div className="w-full lg:w-1.5 h-1.5 lg:h-auto bg-gradient-to-b from-emerald-400 to-teal-600 shrink-0" />

                {hasImage ? (
                    <>
                        {/*
                          Mobile/md: wrapper is flex-row → image + date sit side by side.
                          Desktop (lg+): lg:contents makes the wrapper invisible so image
                          becomes a direct flex child of the article (date block hidden).
                        */}
                        <div className="flex flex-row border-b lg:border-b-0 lg:contents">
                            <div className="relative w-32 self-stretch shrink-0 lg:border-r border-r lg:border-neutral-800/60 border-neutral-800/60 overflow-hidden">
                                <Image
                                    src={cloudinaryThumb(event.image!, 256)}
                                    alt={event.name}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 1024px) 128px, 128px"
                                />
                            </div>
                            {/* Date shown only on mobile (next to image) */}
                            <div className="lg:hidden flex-1">
                                {dateBlock(true)}
                            </div>
                        </div>
                        {/* Date shown only on desktop — hidden on lg because image replaces it */}
                        {/* (nothing — desktop shows image only, no date block) */}
                    </>
                ) : (
                    /* No image: standard date block, full mobile row / fixed desktop column */
                    <div className="flex lg:flex-col items-center justify-center gap-2 lg:gap-0 px-6 py-4 lg:py-6 lg:w-32 shrink-0 border-b lg:border-b-0 lg:border-r border-neutral-800/60">
                        <span className="text-3xl lg:text-4xl font-black text-white tabular-nums leading-none">{day}</span>
                        <div className="lg:text-center">
                            <div className="text-[10px] font-black uppercase tracking-widest text-emerald-500">{month}</div>
                            <div className="text-[10px] font-bold text-gray-500">{year}</div>
                        </div>
                    </div>
                )}

                {/* Event info */}
                <div className="flex-1 flex flex-col lg:flex-row items-center lg:items-center gap-4 p-6">
                    <div className="flex-1 min-w-0 text-center lg:text-left">
                        <h3 className="text-xl lg:text-2xl font-black text-white tracking-tight group-hover:text-emerald-300 transition-colors truncate">
                            {event.name}
                        </h3>
                        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 mt-2">
                            <span className="flex items-center gap-1.5 text-xs text-gray-400">
                                <Calendar size={12} className="text-gray-500 shrink-0" />
                                {formatDate(event.startDate, event.timezone, dateFormat)} · {formatTime(event.startDate, event.timezone)}
                            </span>
                            {event.location?.name && (
                                <span className="flex items-center gap-1.5 text-xs text-gray-400">
                                    <MapPin size={12} className="text-gray-500 shrink-0" />
                                    {event.location.name}
                                </span>
                            )}
                        </div>
                        {orgName && (
                            <div className="flex items-center justify-center lg:justify-start gap-1.5 mt-2">
                                <Users size={11} className="text-gray-600 shrink-0" />
                                <span className="text-xs text-gray-500 font-medium">{orgName}</span>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        {daysUntil && (
                            <span className="hidden lg:inline-flex relative">
                                {isUrgent && (
                                    <span className="absolute inset-0 m-auto w-full aspect-square rounded-full bg-emerald-400/25 animate-ping" style={{ animationDuration: '2s' }} />
                                )}
                                <span className={`relative inline-flex px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${isUrgent ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.25)]' : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'}`}>
                                    {daysUntil}
                                </span>
                            </span>
                        )}
                        <span className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase tracking-widest group-hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20">
                            Get Tickets <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                        </span>
                    </div>
                </div>
            </article>
        </Link>
    );
}
