"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard, Calendar, MapPin, ShoppingCart,
    Users, MessageCircleQuestion, Settings, Home, Percent,
} from "lucide-react";
import { SeatEhLogo } from "@/components/ui/SeatEhLogo";

const NAV = [
    { href: "/admin",           label: "Overview",       icon: LayoutDashboard,       hoverColor: "group-hover:text-emerald-400", section: "Main" },
    { href: "/admin/events",    label: "Events",         icon: Calendar,              hoverColor: "group-hover:text-emerald-400", section: "Management" },
    { href: "/admin/locations", label: "Locations",      icon: MapPin,                hoverColor: "group-hover:text-green-500",   section: "Management" },
    { href: "/admin/orders",    label: "Orders",         icon: ShoppingCart,          hoverColor: "group-hover:text-orange-500",  section: "Management" },
    { href: "/admin/users",     label: "Users",          icon: Users,                 hoverColor: "group-hover:text-pink-500",    section: "Management", adminOnly: true },
    { href: "/admin/faq",       label: "FAQ Templates",  icon: MessageCircleQuestion, hoverColor: "group-hover:text-yellow-400",  section: "Management", superAdminOnly: true },
    { href: "/admin/tax-rates", label: "Tax Rates",      icon: Percent,               hoverColor: "group-hover:text-blue-400",    section: "Management", adminOnly: true },
    { href: "/admin/settings",  label: "Settings",       icon: Settings,              hoverColor: "group-hover:text-gray-300",    section: "System" },
    { href: "/",                label: "View Site",      icon: Home,                  hoverColor: "group-hover:text-emerald-400", section: "System" },
] as const;

export default function AdminSidebar({ role }: { role: string }) {
    const pathname = usePathname();

    const visibleLinks = NAV.filter(link => {
        if ((link as any).adminOnly && role === 'ORGANIZATION') return false;
        if ((link as any).superAdminOnly && !['ADMIN', 'SUPER_ADMIN'].includes(role)) return false;
        return true;
    });

    const sections = Array.from(new Set(visibleLinks.map(l => l.section)));

    return (
        <aside className="w-64 border-r border-neutral-800 bg-neutral-900 p-6 hidden md:flex flex-col shrink-0">
            <div className="mb-10 px-2">
                <SeatEhLogo />
            </div>
            <nav className="flex-1 space-y-1">
                {sections.map((section, i) => (
                    <div key={section} className={i > 0 ? 'mt-6' : ''}>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-4 mb-2">
                            {section}
                        </p>
                        {visibleLinks
                            .filter(l => l.section === section)
                            .map(link => {
                                const isActive = pathname === link.href ||
                                    (link.href !== '/admin' && link.href !== '/' && pathname.startsWith(link.href));
                                return (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all group ${
                                            isActive
                                                ? 'bg-neutral-800 text-white'
                                                : 'text-gray-400 hover:text-white hover:bg-neutral-800'
                                        }`}
                                    >
                                        <link.icon
                                            size={18}
                                            className={isActive ? 'text-emerald-400' : link.hoverColor}
                                        />
                                        <span className="font-medium">{link.label}</span>
                                    </Link>
                                );
                            })
                        }
                    </div>
                ))}
            </nav>
        </aside>
    );
}
