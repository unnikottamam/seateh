import Link from "next/link";
import {
    LayoutDashboard,
    ShoppingCart,
    Users,
    Home,
    Calendar,
    MapPin,
    Settings,
    MessageCircleQuestion
} from "lucide-react";

import AdminHeader from "@/components/admin/AdminHeader";
import { SeatEhLogo } from "@/components/ui/SeatEhLogo";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const session = await auth.api.getSession({ headers: await headers() });
    return (
        <div className="flex h-screen bg-neutral-950 text-white font-sans overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 border-r border-neutral-800 bg-neutral-900 p-6 hidden md:flex flex-col">
                <div className="mb-10 px-2">
                    <SeatEhLogo />
                </div>

                <nav className="space-y-1 flex-1">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-4 mb-2">Main</p>
                    <Link
                        href="/admin"
                        className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                    >
                        <LayoutDashboard size={18} className="group-hover:text-emerald-400 transition-colors" />
                        <span className="font-medium">Overview</span>
                    </Link>

                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-4 mb-2 mt-6">Management</p>
                    <Link
                        href="/admin/events"
                        className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                    >
                        <Calendar size={18} className="group-hover:text-emerald-400 transition-colors" />
                        <span className="font-medium">Events</span>
                    </Link>
                    <Link
                        href="/admin/locations"
                        className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                    >
                        <MapPin size={18} className="group-hover:text-green-500 transition-colors" />
                        <span className="font-medium">Locations</span>
                    </Link>
                    <Link
                        href="/admin/orders"
                        className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                    >
                        <ShoppingCart size={18} className="group-hover:text-orange-500 transition-colors" />
                        <span className="font-medium">Orders</span>
                    </Link>

                    {(session?.user as any)?.role !== 'ORGANIZATION' && (
                        <Link
                            href="/admin/users"
                            className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                        >
                            <Users size={18} className="group-hover:text-pink-500 transition-colors" />
                            <span className="font-medium">Users</span>
                        </Link>
                    )}
                    {['ADMIN', 'SUPER_ADMIN'].includes((session?.user as any)?.role ?? '') && (
                        <Link
                            href="/admin/faq"
                            className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                        >
                            <MessageCircleQuestion size={18} className="group-hover:text-yellow-400 transition-colors" />
                            <span className="font-medium">FAQ Templates</span>
                        </Link>
                    )}

                    <div className="mt-auto pt-10">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-4 mb-2">System</p>
                        <Link
                            href="/admin/settings"
                            className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group"
                        >
                            <Settings size={18} className="group-hover:text-gray-300 transition-colors" />
                            <span className="font-medium">Settings</span>
                        </Link>
                        <Link
                            href="/"
                            className="flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-all group mt-2"
                        >
                            <Home size={18} className="group-hover:text-emerald-400 transition-colors" />
                            <span className="font-medium">View Site</span>
                        </Link>
                    </div>
                </nav>
            </aside>

            {/* Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <AdminHeader />
                <main className="flex-1 overflow-y-auto p-8 relative">
                    <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-emerald-500/5 to-transparent pointer-events-none"></div>
                    <div className="relative z-10">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
