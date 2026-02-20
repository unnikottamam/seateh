"use client"

import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import AdminDataTable from "@/components/admin/AdminDataTable";

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/orders'); // Assuming we have or need this API
            // For now, let's use the same logic as the old server component but in client
            // Actually, I'll need a dedicated API for orders to support search/filter easily
            const ordersRes = await fetch('/api/orders');
            if (ordersRes.ok) setOrders(await ordersRes.json());
        } catch (error) {
            console.error('Failed to fetch data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const columns = [
        {
            header: "Order ID",
            key: "id",
            className: "font-mono text-xs text-gray-400"
        },
        {
            header: "Customer",
            key: "name",
            className: "font-medium text-white"
        },
        {
            header: "Email",
            key: "email"
        },
        {
            header: "Event",
            key: "eventName",
            render: (row) => row.eventName || 'N/A'
        },
        {
            header: "Amount",
            key: "total",
            render: (row) => `$${row.total}`
        },
        {
            header: "Status",
            key: "status",
            render: (row) => (
                <Badge variant={row.status === 'PAID' ? 'success' : 'secondary'} className={row.status === 'PAID' ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20' : ''}>
                    {row.status}
                </Badge>
            )
        },
        {
            header: "Date",
            key: "createdAt",
            render: (row) => new Date(row.createdAt).toLocaleDateString()
        }
    ];

    const filterOptions = [
        {
            key: "status",
            label: "Status",
            options: [
                { label: "Paid", value: "PAID" },
                { label: "Pending", value: "PENDING" }
            ]
        }
    ];

    if (loading) return <div className="p-8 text-center text-gray-500 text-sm">Loading orders...</div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
                <p className="text-muted-foreground">Monitor ticket sales and customer bookings.</p>
            </div>

            <AdminDataTable
                columns={columns}
                data={orders}
                searchKey="name"
                filterOptions={filterOptions}
                pageSize={10}
            />
        </div>
    );
}
