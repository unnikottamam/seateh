"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import {
    Users,
    Calendar,
    ShoppingCart,
    TrendingUp,
    DollarSign,
    Ticket
} from "lucide-react";

interface DashboardStats {
    totalRevenue: number
    totalOrders: number
    totalEvents: number
    totalUsers: number
    ticketsSold: number
}

export default function AdminOverviewPage() {
    const router = useRouter();
    const { data: session } = authClient.useSession();
    const [stats, setStats] = useState<DashboardStats>({
        totalRevenue: 0,
        totalOrders: 0,
        totalEvents: 0,
        totalUsers: 0,
        ticketsSold: 0
    });
    const [loading, setLoading] = useState(true);

    // Redirect ORGANIZATION users with no payment gateway to profile setup
    useEffect(() => {
        const role = (session?.user as any)?.role;
        const userId = session?.user?.id;
        if (role !== 'ORGANIZATION' || !userId) return;
        fetch(`/api/organizations/${userId}/gateways`)
            .then(r => r.ok ? r.json() : [])
            .then((gateways: any[]) => {
                if (Array.isArray(gateways) && gateways.length === 0) {
                    router.replace('/admin/profile#payment-gateway');
                }
            })
            .catch(() => {});
    }, [session, router]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [ordersRes, eventsRes, usersRes] = await Promise.all([
                    fetch('/api/orders'),
                    fetch('/api/events'),
                    fetch('/api/users')
                ]);

                const orders = ordersRes.ok ? await ordersRes.json() : [];
                const events = eventsRes.ok ? await eventsRes.json() : [];
                const users = usersRes.ok ? await usersRes.json() : [];

                setStats({
                    totalRevenue: orders.reduce((sum: number, o: any) => sum + (o.status === 'PAID' ? o.total : 0), 0),
                    totalOrders: orders.length,
                    totalEvents: events.length,
                    totalUsers: users.length,
                    ticketsSold: orders.reduce((sum: number, o: any) => sum + (o.itemCount || 0), 0)
                });
            } catch (error) {
                console.error('Failed to fetch stats');
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const cards = [
        { label: "Total Revenue", value: `$${stats.totalRevenue}`, icon: DollarSign, color: "text-green-500", bg: "bg-green-500/10" },
        { label: "Tickets Sold", value: stats.ticketsSold, icon: Ticket, color: "text-teal-400", bg: "bg-teal-400/10" },
        { label: "Total Orders", value: stats.totalOrders, icon: ShoppingCart, color: "text-orange-500", bg: "bg-orange-500/10" },
        { label: "Active Events", value: stats.totalEvents, icon: Calendar, color: "text-emerald-400", bg: "bg-emerald-400/10" },
        { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-pink-500", bg: "bg-pink-500/10" },
        { label: "Growth", value: "+12.5%", icon: TrendingUp, color: "text-cyan-500", bg: "bg-cyan-500/10" },
    ];

    if (loading) return <div className="p-8 text-center text-gray-500 text-sm">Loading dashboard...</div>;

    return (
        <div className="space-y-10 font-sans pb-10">
            <div className="flex flex-col gap-1">
                <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent">
                    Dashboard Overview
                </h1>
                <p className="text-gray-500 font-medium">
                    Welcome to the <span className="text-emerald-500">SeatEh</span> administration hub.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cards.map((card) => (
                    <div key={card.label} className="group p-6 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-5 hover:border-emerald-500/40 hover:bg-neutral-800/50 transition-all duration-300 cursor-default">
                        <div className={`p-4 rounded-xl ${card.bg} ${card.color} group-hover:scale-110 transition-transform duration-300`}>
                            <card.icon size={28} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">{card.label}</p>
                            <h3 className="text-3xl font-black text-white">{card.value}</h3>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10">
                <div className="relative group p-8 bg-neutral-900 border border-neutral-800 rounded-3xl h-80 flex flex-col items-center justify-center overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-400 opacity-50"></div>
                    <TrendingUp className="text-emerald-500/15 absolute -bottom-10 -right-10" size={200} />
                    <p className="text-gray-400 font-medium z-10">Revenue Analytics</p>
                    <p className="text-gray-600 text-sm z-10 mt-2 italic">Chart visualization coming in next update</p>
                </div>
                <div className="relative group p-8 bg-neutral-900 border border-neutral-800 rounded-3xl h-80 flex flex-col items-center justify-center overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-teal-500 to-emerald-400 opacity-50"></div>
                    <Ticket className="text-emerald-500/10 absolute -bottom-10 -right-10" size={200} />
                    <p className="text-gray-400 font-medium z-10">Distribution by Category</p>
                    <p className="text-gray-600 text-sm z-10 mt-2 italic">Map visualization coming in next update</p>
                </div>
            </div>
        </div>
    );
}
