"use client"

import { useState, useEffect, useMemo } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Download, Mail } from "lucide-react";
import AdminDataTable, { type Column, type FilterOption } from "@/components/admin/AdminDataTable";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

interface TicketSelection {
    name: string
    categoryLabel?: string
    subType?: string
    price: number
    quantity: number
}

interface Order {
    id: string
    firstName: string
    lastName: string
    name?: string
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
    ticketSelections?: TicketSelection[]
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
            key: "firstName",
            className: "font-medium text-white",
            render: (row) => `${row.firstName} ${row.lastName}`.trim() || row.name || 'N/A'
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
                searchKey="firstName"
                filterOptions={filterOptions}
                pageSize={10}
            />

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                {isDialogOpen && selectedOrder && (
                    <DialogContent onOpenChange={setIsDialogOpen} className="sm:max-w-[520px] p-0 overflow-hidden border-neutral-800 bg-neutral-950">
                        <DialogHeader className="p-6 pb-0 pr-12">
                            <DialogTitle className="text-2xl font-bold text-white">
                                Order Details
                            </DialogTitle>
                            <p className="text-sm text-emerald-400 font-bold mt-1 uppercase tracking-tight font-mono">
                                {selectedOrder.id.slice(0, 8).toUpperCase()}
                            </p>
                        </DialogHeader>

                        <div className="p-6 space-y-4 text-sm text-gray-300">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-900/50 p-4 rounded-xl border border-neutral-800">
                                <div className="space-y-1">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500">Customer Name</p>
                                    <p className="font-bold text-white">{`${selectedOrder.firstName} ${selectedOrder.lastName}`.trim() || selectedOrder.name || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500">Email</p>
                                    <p className="font-bold text-white">{selectedOrder.email || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500">Event</p>
                                    <p className="font-bold text-white">{selectedOrder.eventName || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500">Status</p>
                                    <Badge variant={selectedOrder.status === 'PAID' ? 'success' : 'secondary'} className={selectedOrder.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-400' : ''}>
                                        {selectedOrder.status}
                                    </Badge>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500">Total</p>
                                    <p className="font-bold text-white">${selectedOrder.total}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500">Date</p>
                                    <p className="font-bold text-white">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
                                </div>
                            </div>

                            {selectedOrder.ticketSelections && selectedOrder.ticketSelections.length > 0 ? (
                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-3">
                                        Tickets Ordered ({selectedOrder.ticketSelections.reduce((sum, t) => sum + t.quantity, 0)})
                                    </p>
                                    <div className="space-y-2">
                                        {selectedOrder.ticketSelections.map((ticket, i) => (
                                            <div key={i} className="flex justify-between items-center bg-neutral-900/50 p-3 rounded-xl border border-neutral-800">
                                                <div>
                                                    <p className="text-white font-bold">{ticket.name}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {[ticket.categoryLabel, ticket.subType].filter(Boolean).join(' • ')}
                                                        {[ticket.categoryLabel, ticket.subType].filter(Boolean).length > 0 ? ' • ' : ''}
                                                        {ticket.quantity} × ${ticket.price}
                                                    </p>
                                                </div>
                                                <p className="font-bold text-white">${(ticket.price * ticket.quantity).toFixed(2)}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-3">
                                        Reserved Seats ({selectedOrder.seats?.length || 0})
                                    </p>
                                    {selectedOrder.seats && selectedOrder.seats.length > 0 ? (
                                        <div className="space-y-2">
                                            {selectedOrder.seats.map(seat => (
                                                <div key={seat.id} className="flex justify-between items-center bg-neutral-900/50 p-3 rounded-xl border border-neutral-800">
                                                    <div>
                                                        <p className="text-white font-bold">Row {seat.rowLabel || String.fromCharCode(64 + seat.row)} — Seat {seat.colLabel || seat.col}</p>
                                                        <p className="text-xs text-gray-500 capitalize">{seat.level} Level • {seat.type}</p>
                                                    </div>
                                                    <p className="font-bold text-white">${seat.price}</p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 text-xs italic bg-neutral-900/50 p-4 rounded-xl border border-neutral-800">
                                            No specific seat information available for this order.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {['PAID', 'CONFIRMED', 'MANUAL_RESERVED'].includes(selectedOrder.status) && (
                            <DialogFooter className="px-6 pb-6 pt-4 border-t border-neutral-800 flex items-center">
                                <Button
                                    variant="ghost"
                                    className="mr-auto h-12 px-6 rounded-xl hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors font-bold"
                                    onClick={async () => {
                                        try {
                                            await fetch(`/api/orders/${selectedOrder.id}/email`, { method: 'POST' });
                                        } catch (e) {
                                            console.error(e);
                                        }
                                    }}
                                >
                                    <Mail size={16} className="mr-2" />
                                    Resend Email
                                </Button>
                                <a href={`/tickets/${selectedOrder.id}`} target="_blank" className="inline-flex">
                                    <Button className="h-12 px-8 rounded-xl bg-emerald-700 hover:bg-emerald-600 font-bold shadow-lg shadow-emerald-700/20">
                                        <Download size={16} className="mr-2" />
                                        Download PDF
                                    </Button>
                                </a>
                            </DialogFooter>
                        )}
                    </DialogContent>
                )}
            </Dialog>
        </div>
    );
}
