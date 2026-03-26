"use client"

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Eye, Globe, Clock, Ticket } from "lucide-react";
import AdminDataTable, { type Column } from "@/components/admin/AdminDataTable";
import LocationDialog from "@/components/admin/LocationDialog";
import LocationPreviewDialog from "@/components/admin/LocationPreviewDialog";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { authClient } from "@/lib/auth-client";

interface Location {
    id: string
    name: string
    address: string
    eventName?: string
    rows: number
    cols: number
    sections?: { name: string; price: number; color: string }[]
    seatingMap?: any[]
    status: string
    createdBy: string
}

export default function AdminLocationsPage() {
    const { data: session } = authClient.useSession();
    const userRole = (session?.user as any)?.role;
    const userId = session?.user?.id;
    const searchParams = useSearchParams();
    const highlightId = searchParams.get('highlight');

    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const initialLoadDone = useRef(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedLoc, setSelectedLoc] = useState<Location | null>(null);
    const [previewLocation, setPreviewLocation] = useState<Location | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    // Status Dialog State
    const [statusConfig, setStatusConfig] = useState<{
        open: boolean
        type: StatusDialogType
        title: string
        description: string
        onConfirm?: () => void
    }>({ open: false, type: "info", title: "", description: "" });

    const fetchData = async () => {
        if (!initialLoadDone.current) setLoading(true);
        try {
            const res = await fetch('/api/locations');
            if (res.ok) setLocations(await res.json());
        } catch (error) {
            console.error('Failed to fetch data');
        } finally {
            initialLoadDone.current = true;
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (!highlightId || loading) return;
        const timer = setTimeout(() => {
            const row = document.querySelector(`[data-row-id="${highlightId}"]`);
            row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 200);
        return () => clearTimeout(timer);
    }, [highlightId, loading]);

    const handleDelete = async (id: string) => {
        setStatusConfig({
            open: true,
            type: "confirm",
            title: "Delete Venue?",
            description: "Are you sure you want to delete this location? It must not be used by any events.",
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/locations/${id}`, { method: 'DELETE' });
                    if (res.ok) {
                        fetchData();
                    } else {
                        const err = await res.json();
                        setStatusConfig({
                            open: true,
                            type: "error",
                            title: "Deletion Failed",
                            description: err.error || "Failed to delete location"
                        });
                    }
                } catch (error) {
                    console.error(error);
                }
            }
        });
    };

    const handlePublish = async (id: string) => {
        setStatusConfig({
            open: true,
            type: "confirm",
            title: "Publish Venue?",
            description: "Once published, this venue will be visible to the public and cannot be unpublished. Are you sure?",
            onConfirm: async () => {
                try {
                    const res = await fetch(`/api/locations/${id}/publish`, { method: 'POST' });
                    if (res.ok) {
                        fetchData();
                    } else {
                        const err = await res.json();
                        setStatusConfig({
                            open: true,
                            type: "error",
                            title: "Publish Failed",
                            description: err.error || "Failed to publish venue."
                        });
                    }
                } catch {
                    console.error('Failed to publish');
                }
            }
        });
    };

    const columns: Column<Location>[] = [
        {
            header: "Venue",
            key: "name",
            render: (row) => (
                <div className="space-y-0.5">
                    <div className="font-bold text-white">{row.name}</div>
                    {row.eventName && <div className="text-[11px] text-emerald-400 font-medium">{row.eventName}</div>}
                </div>
            )
        },
        {
            header: "Address",
            key: "address",
            className: "text-gray-400 text-xs italic"
        },
        {
            header: "Capacity",
            key: "capacity",
            render: (row) => {
                const isTicketsOnly = row.rows === 0 && row.cols === 0;
                if (isTicketsOnly) {
                    return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border bg-violet-500/10 border-violet-500/20 text-violet-400">
                            <Ticket size={9} />
                            Tickets Only
                        </span>
                    );
                }
                return `${row.rows} Rows × ${row.cols} Cols (${row.rows * row.cols} seats)`;
            }
        },
        {
            header: "Sections",
            key: "sections",
            render: (row) => row.sections?.map(s => s.name).join(', ') || 'N/A'
        },
        {
            header: "Status",
            key: "status",
            render: (row) => (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                    row.status === 'PUBLISHED'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : 'bg-neutral-800/60 border-neutral-700/40 text-gray-500'
                }`}>
                    {row.status === 'PUBLISHED' ? <Globe size={10} /> : <Clock size={10} />}
                    {row.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                </span>
            )
        },
        {
            header: "Actions",
            key: "actions",
            className: "text-right",
            render: (row) => {
                const canManage = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN' || row.createdBy === userId;
                return (
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Preview"
                            onClick={() => { setPreviewLocation(row); setPreviewOpen(true); }}
                            className="text-blue-400 hover:text-blue-300"
                        >
                            <Eye size={16} />
                        </Button>
                        {canManage && row.status !== 'PUBLISHED' && (
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Publish"
                                onClick={() => handlePublish(row.id)}
                                className="text-emerald-500 hover:text-emerald-400"
                            >
                                <Globe size={16} />
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() => {
                                setSelectedLoc(row);
                                setDialogOpen(true);
                            }}
                        >
                            <Edit size={16} />
                        </Button>
                        {(userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-400"
                                title="Delete"
                                onClick={() => handleDelete(row.id)}
                            >
                                <Trash2 size={16} />
                            </Button>
                        )}
                    </div>
                );
            }
        }
    ];

    if (loading) return <div className="p-8 text-center text-gray-500 text-sm">Loading locations...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
                    <p className="text-muted-foreground">Manage your venues and seating layouts.</p>
                </div>
                <Button className="gap-2" onClick={() => {
                    setSelectedLoc(null);
                    setDialogOpen(true);
                }}>
                    <Plus size={16} />
                    Add Location
                </Button>
            </div>

            <AdminDataTable
                columns={columns}
                data={locations}
                searchKey="name"
                pageSize={10}
                rowClassName={(row) => {
                    if (row.id === highlightId) return 'animate-row-highlight';
                    if (row.status !== 'PUBLISHED') return 'animate-row-glow';
                    return '';
                }}
            />

            <LocationDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                location={selectedLoc}
                onSuccess={fetchData}
            />

            <LocationPreviewDialog
                open={previewOpen}
                onOpenChange={setPreviewOpen}
                location={previewLocation}
            />

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </div>
    );
}
