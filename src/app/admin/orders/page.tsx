"use client"

import { useState, useEffect, useMemo } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Download, Mail } from "lucide-react";
import AdminDataTable, { type Column, type FilterOption } from "@/components/admin/AdminDataTable";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

interface Order {
    id: string
    name: string
    email: string
    eventName: string
    total: number
    status: string
    createdAt: string
    itemCount: number
    seats?: {
        id: string
        row: number
        col: number
        rowLabel?: string
        colLabel?: string
        level: string
        type: string
        price: number
    }[]
}

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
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

    const uniqueEvents = useMemo(() => {
        const events = new Set(orders.map(o => o.eventName).filter(Boolean));
        return Array.from(events).map(e => ({ label: e, value: e }));
    }, [orders]);

    const handleViewOrder = (order: Order) => {
        setSelectedOrder(order);
        setIsDialogOpen(true);
    };

    const columns: Column<Order>[] = [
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
            header: "Event",
            key: "eventName",
            render: (row) => row.eventName || 'N/A'
        },
        {
            header: "Seats",
            key: "seats",
            render: (row) => row.seats?.length
                ? row.seats.map(s => `${s.rowLabel || String.fromCharCode(64 + s.row)}-${s.colLabel || s.col}`).join(', ')
                : 'N/A'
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
        },
        {
            header: "Actions",
            key: "actions",
            className: "text-right",
            render: (row) => (
                <div className="flex justify-end gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleViewOrder(row)}
                        title="View Details"
                    >
                        <Eye size={16} />
                    </Button>
                </div>
            )
        }
    ];

    const filterOptions: FilterOption[] = [
        {
            key: "status",
            label: "Status",
            options: [
                { label: "Paid", value: "PAID" },
                { label: "Pending", value: "PENDING" }
            ]
        },
        {
            key: "eventName",
            label: "Event",
            options: uniqueEvents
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

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                {isDialogOpen && selectedOrder && (
                    <DialogContent onOpenChange={setIsDialogOpen}>
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                                Order Details
                            </DialogTitle>
                            <DialogDescription>
                                Order ID: <span className="font-mono">{selectedOrder.id}</span>
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 text-sm text-gray-300">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-900/50 p-4 rounded-xl border border-neutral-800">
                                <div>
                                    <p className="text-gray-500 text-xs uppercase mb-1">Customer Name</p>
                                    <p className="font-medium text-white">{selectedOrder.name || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500 text-xs uppercase mb-1">Email</p>
                                    <p className="font-medium text-white">{selectedOrder.email || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500 text-xs uppercase mb-1">Event</p>
                                    <p className="font-medium text-white">{selectedOrder.eventName || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500 text-xs uppercase mb-1">Status</p>
                                    <Badge variant={selectedOrder.status === 'PAID' ? 'success' : 'secondary'} className={selectedOrder.status === 'PAID' ? 'bg-green-500/10 text-green-500' : ''}>
                                        {selectedOrder.status}
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-gray-500 text-xs uppercase mb-1">Total</p>
                                    <p className="font-medium text-white">${selectedOrder.total}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500 text-xs uppercase mb-1">Date</p>
                                    <p className="font-medium text-white">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
                                </div>
                            </div>

                            <div>
                                <h3 className="text-white font-medium mb-3">Reserved Seats ({selectedOrder.seats?.length || 0})</h3>
                                {selectedOrder.seats && selectedOrder.seats.length > 0 ? (
                                    <div className="space-y-2">
                                        {selectedOrder.seats.map(seat => (
                                            <div key={seat.id} className="flex justify-between items-center bg-neutral-800/50 p-3 rounded-lg border border-neutral-800">
                                                <div>
                                                    <p className="text-white font-medium">Row {seat.rowLabel || String.fromCharCode(64 + seat.row)} - Seat {seat.colLabel || seat.col}</p>
                                                    <p className="text-xs text-gray-400 capitalize">{seat.level} Level • {seat.type}</p>
                                                </div>
                                                <div className="font-semibold text-white">
                                                    ${seat.price}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-gray-500 text-xs italic bg-neutral-900/50 p-4 rounded-xl border border-neutral-800">
                                        No specific seat information available for this order.
                                    </div>
                                )}
                            </div>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0 flex-wrap">
                            <Button
                                variant="outline"
                                className="mr-auto"
                                onClick={async () => {
                                    try {
                                        const res = await fetch(`/api/orders/${selectedOrder.id}/email`, { method: 'POST' });
                                        if (res.ok) alert("Confirmation email sent successfully.");
                                        else alert("Failed to send email.");
                                    } catch (e) {
                                        console.error(e);
                                    }
                                }}
                            >
                                <Mail size={16} className="mr-2" />
                                Resend Email
                            </Button>
                            <a
                                href={`/api/orders/${selectedOrder.id}/ticket`}
                                target="_blank"
                                className="inline-flex"
                            >
                                <Button className="bg-emerald-700 hover:bg-emerald-600 font-bold border-none shadow-lg shadow-emerald-700/20 mr-2 sm:mr-0">
                                    <Download size={16} className="mr-2" />
                                    Download PDF
                                </Button>
                            </a>
                            <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Close</Button>
                        </DialogFooter>
                    </DialogContent>
                )}
            </Dialog>
        </div>
    );
}
