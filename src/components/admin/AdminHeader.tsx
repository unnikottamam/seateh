"use client"

import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    LogOut, User, Settings, Menu, X,
    LayoutDashboard, Calendar, MapPin, ShoppingCart,
    Users, MessageCircleQuestion, Home,
} from "lucide-react";
import { SeatEhLogo } from "@/components/ui/SeatEhLogo";

const NAV = [
    { href: "/admin",           label: "Overview",       icon: LayoutDashboard,       hoverColor: "group-hover:text-emerald-400", section: "Main" },
    { href: "/admin/events",    label: "Events",         icon: Calendar,              hoverColor: "group-hover:text-emerald-400", section: "Management" },
    { href: "/admin/locations", label: "Locations",      icon: MapPin,                hoverColor: "group-hover:text-green-500",   section: "Management" },
    { href: "/admin/orders",    label: "Orders",         icon: ShoppingCart,          hoverColor: "group-hover:text-orange-500",  section: "Management" },
    { href: "/admin/users",     label: "Users",          icon: Users,                 hoverColor: "group-hover:text-pink-500",    section: "Management", adminOnly: true },
    { href: "/admin/faq",       label: "FAQ Templates",  icon: MessageCircleQuestion, hoverColor: "group-hover:text-yellow-400",  section: "Management", superAdminOnly: true },
    { href: "/admin/settings",  label: "Settings",       icon: Settings,              hoverColor: "group-hover:text-gray-300",    section: "System" },
    { href: "/",                label: "View Site",      icon: Home,                  hoverColor: "group-hover:text-emerald-400", section: "System" },
] as const;

export default function AdminHeader() {
    const { data: session } = authClient.useSession();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const pathname = usePathname();

    const user = session?.user as any;
    const userName = user?.name || (user?.email ? user.email.split('@')[0] : "Admin");
    const userRole = (user?.role || "Administrator").replace(/_/g, ' ');
    const role: string = user?.role ?? '';

    const visibleLinks = NAV.filter(link => {
        if ((link as any).adminOnly && role === 'ORGANIZATION') return false;
        if ((link as any).superAdminOnly && !['ADMIN', 'SUPER_ADMIN'].includes(role)) return false;
        return true;
    });

    const sections = Array.from(new Set(visibleLinks.map(l => l.section)));

    const NavLink = ({ link, onClick }: { link: typeof NAV[number]; onClick?: () => void }) => {
        const isActive = pathname === link.href || (link.href !== '/admin' && link.href !== '/' && pathname.startsWith(link.href));
        return (
            <Link
                href={link.href}
                onClick={onClick}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all group ${
                    isActive
                        ? 'bg-neutral-800 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-neutral-800'
                }`}
            >
                <link.icon size={18} className={isActive ? 'text-emerald-400' : link.hoverColor} />
                <span className="font-medium">{link.label}</span>
            </Link>
        );
    };

    return (
        <>
            <header className="h-16 border-b border-neutral-800 bg-neutral-950/50 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-8 flex items-center justify-between">
                {/* Mobile hamburger */}
                <button
                    type="button"
                    aria-label="Open navigation"
                    className="md:hidden p-2 rounded-xl text-gray-400 hover:text-white hover:bg-neutral-800 transition-colors"
                    onClick={() => setDrawerOpen(true)}
                >
                    <Menu size={20} />
                </button>
                <div className="hidden md:block" />

                {/* Right: user menu */}
                <div className="flex items-center gap-4">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button type="button" className="flex items-center gap-3 group outline-none">
                                <div className="text-right hidden sm:block">
                                    <p className="text-sm font-medium text-white group-hover:text-emerald-400 transition-colors">
                                        {userName}
                                    </p>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-tighter">
                                        {userRole}
                                    </p>
                                </div>
                                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-neutral-800 flex items-center justify-center text-emerald-400 font-bold group-hover:border-emerald-500/50 transition-all">
                                    {userName.charAt(0).toUpperCase()}
                                </div>
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 bg-neutral-900 border-neutral-800 text-neutral-200">
                            <DropdownMenuLabel>My Account</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <Link href="/admin/profile" className="w-full">
                                <DropdownMenuItem className="cursor-pointer">
                                    <User className="mr-2 h-4 w-4" />
                                    <span>Profile</span>
                                </DropdownMenuItem>
                            </Link>
                            <Link href="/admin/settings" className="w-full">
                                <DropdownMenuItem className="cursor-pointer">
                                    <Settings className="mr-2 h-4 w-4" />
                                    <span>Settings</span>
                                </DropdownMenuItem>
                            </Link>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => { window.location.href = '/'; } } })}
                                className="text-red-400 hover:text-red-400 hover:bg-red-400/10 focus:bg-red-400/10 cursor-pointer"
                            >
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Log out</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            {/* Mobile drawer */}
            {drawerOpen && (
                <div className="fixed inset-0 z-[300] md:hidden">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm"
                        onClick={() => setDrawerOpen(false)}
                    />
                    {/* Drawer panel */}
                    <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-neutral-900 border-r border-neutral-800 flex flex-col p-5 animate-in slide-in-from-left duration-200">
                        <div className="flex items-center justify-between mb-8 px-2">
                            <SeatEhLogo />
                            <button
                                type="button"
                                aria-label="Close navigation"
                                onClick={() => setDrawerOpen(false)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-neutral-800 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <nav className="space-y-1 flex-1 overflow-y-auto">
                            {sections.map((section, i) => (
                                <div key={section} className={i > 0 ? 'mt-6' : ''}>
                                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-4 mb-1">
                                        {section}
                                    </p>
                                    {visibleLinks
                                        .filter(l => l.section === section)
                                        .map(link => (
                                            <NavLink key={link.href} link={link} onClick={() => setDrawerOpen(false)} />
                                        ))
                                    }
                                </div>
                            ))}
                        </nav>
                    </aside>
                </div>
            )}
        </>
    );
}
