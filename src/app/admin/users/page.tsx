"use client"

import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Eye, ShieldCheck, ShieldOff } from "lucide-react";
import AdminDataTable, { type Column } from "@/components/admin/AdminDataTable";
import UserDialog from "@/components/admin/UserDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { StatusDialog, type StatusDialogType } from "@/components/ui/StatusDialog";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

interface User {
    id: string
    name: string
    email: string
    role: string
    slug?: string
    phone?: string
    address?: string
    emailVerified: string | null
    createdAt: string
}

const roleBadgeClass: Record<string, string> = {
    SUPER_ADMIN: 'bg-purple-500/10 text-purple-400 hover:bg-purple-500/20',
    ADMIN: 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20',
    ORGANIZATION: 'bg-blue-500/10 text-blue-400 hover:bg-blue-500/20',
}

export default function AdminUsersPage() {
    const { data: session, isPending } = authClient.useSession();
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [viewUser, setViewUser] = useState<User | null>(null);
    const [verifying, setVerifying] = useState(false);

    const [statusConfig, setStatusConfig] = useState<{
        open: boolean; type: StatusDialogType; title: string; description: string; onConfirm?: () => void
    }>({ open: false, type: 'info', title: '', description: '' });

    useEffect(() => {
        if (!isPending && session && (session?.user as any)?.role === "ORGANIZATION") {
            router.push("/admin");
        }
    }, [session, isPending, router]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/users');
            if (res.ok) setUsers(await res.json());
        } catch (error) {
            console.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const handleView = async (user: User) => {
        const res = await fetch(`/api/users/${user.id}`);
        if (res.ok) setViewUser(await res.json());
    };

    const handleVerify = async (verify: boolean) => {
        if (!viewUser) return;
        setVerifying(true);
        try {
            const res = await fetch(`/api/users/${viewUser.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ verify }),
            });
            if (res.ok) {
                const updated = await res.json();
                setViewUser(prev => prev ? { ...prev, emailVerified: updated.emailVerified } : prev);
                fetchData();
            } else {
                setStatusConfig({ open: true, type: 'error', title: 'Failed', description: 'Could not update verification status.' });
            }
        } finally {
            setVerifying(false);
        }
    };

    const columns: Column<User>[] = [
        { header: "Name", key: "name", className: "font-medium text-white" },
        { header: "Email", key: "email" },
        {
            header: "Role",
            key: "role",
            render: (row) => (
                <Badge variant="secondary" className={roleBadgeClass[row.role] ?? ''}>
                    {row.role.replace(/_/g, ' ')}
                </Badge>
            )
        },
        {
            header: "Verified",
            key: "emailVerified",
            render: (row) => (
                <Badge variant="outline" className={row.emailVerified ? 'text-emerald-400 border-emerald-500/20' : 'text-gray-500 border-gray-500/20'}>
                    {row.emailVerified ? 'Verified' : 'Unverified'}
                </Badge>
            )
        },
        {
            header: "Joined",
            key: "createdAt",
            render: (row) => new Date(row.createdAt).toLocaleDateString()
        },
        {
            header: "Actions",
            key: "actions",
            className: "text-right",
            render: (row) => (
                <div className="flex justify-end">
                    <Button variant="ghost" size="icon" title="View & Verify" onClick={() => handleView(row)}>
                        <Eye size={16} />
                    </Button>
                </div>
            )
        }
    ];

    if (loading) return <div className="p-8 text-center text-gray-500 text-sm">Loading users...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center pr-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Users</h1>
                    <p className="text-muted-foreground">Manage system users and their roles.</p>
                </div>
                <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create User
                </Button>
            </div>

            <AdminDataTable
                columns={columns}
                data={users}
                searchKey="name"
                pageSize={10}
            />

            <UserDialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
                onSuccess={fetchData}
            />

            {/* View & Verify Modal */}
            <Dialog open={!!viewUser} onOpenChange={(open) => { if (!open) setViewUser(null); }}>
                {viewUser && (
                    <DialogContent
                        onOpenChange={() => setViewUser(null)}
                        className="sm:max-w-[480px] p-0 overflow-hidden border-neutral-800 bg-neutral-950"
                    >
                        <DialogHeader className="p-6 pb-0 pr-12">
                            <DialogTitle className="text-2xl font-bold text-white">
                                User Profile
                            </DialogTitle>
                            <p className="text-sm font-bold mt-1 uppercase tracking-tight" style={{ color: viewUser.emailVerified ? '#34d399' : '#f87171' }}>
                                {viewUser.emailVerified ? 'Verified' : 'Not Verified'}
                            </p>
                        </DialogHeader>

                        <div className="p-6">
                            <div className="bg-neutral-900/50 rounded-xl border border-neutral-800 divide-y divide-neutral-800">
                                <div className="flex items-center justify-between px-4 py-3">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Name</p>
                                    <p className="font-bold text-white text-right">{viewUser.name || '—'}</p>
                                </div>
                                <div className="flex items-center justify-between px-4 py-3">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Email</p>
                                    <p className="font-bold text-white text-right break-all">{viewUser.email}</p>
                                </div>
                                <div className="flex items-center justify-between px-4 py-3">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Role</p>
                                    <Badge variant="secondary" className={roleBadgeClass[viewUser.role] ?? ''}>
                                        {viewUser.role.replace(/_/g, ' ')}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between px-4 py-3">
                                    <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Joined</p>
                                    <p className="font-bold text-white text-right">{new Date(viewUser.createdAt).toLocaleDateString()}</p>
                                </div>
                                {viewUser.phone && (
                                    <div className="flex items-center justify-between px-4 py-3">
                                        <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Phone</p>
                                        <p className="font-bold text-white text-right">{viewUser.phone}</p>
                                    </div>
                                )}
                                {viewUser.slug && (
                                    <div className="flex items-center justify-between px-4 py-3">
                                        <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Slug</p>
                                        <p className="font-bold text-white text-right font-mono">{viewUser.slug}</p>
                                    </div>
                                )}
                                {viewUser.address && (
                                    <div className="flex items-center justify-between px-4 py-3">
                                        <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Address</p>
                                        <p className="font-bold text-white text-right">{viewUser.address}</p>
                                    </div>
                                )}
                                {viewUser.emailVerified && (
                                    <div className="flex items-center justify-between px-4 py-3">
                                        <p className="text-xs font-black uppercase tracking-widest text-gray-500 shrink-0 w-24">Verified On</p>
                                        <p className="font-bold text-white text-right">{new Date(viewUser.emailVerified).toLocaleString()}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <DialogFooter className="px-6 pb-6 pt-4 border-t border-neutral-800 flex flex-col-reverse sm:flex-row sm:items-center gap-2">
                            <Button
                                variant="ghost"
                                className="w-full sm:w-auto sm:mr-auto h-12 px-6 rounded-xl hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors font-bold"
                                onClick={() => setViewUser(null)}
                            >
                                Close
                            </Button>
                            {viewUser.emailVerified ? (
                                <Button
                                    variant="ghost"
                                    disabled={verifying}
                                    onClick={() => setStatusConfig({
                                        open: true,
                                        type: 'confirm',
                                        title: 'Revoke Verification?',
                                        description: `This will mark ${viewUser.name || viewUser.email} as unverified.`,
                                        onConfirm: () => handleVerify(false),
                                    })}
                                    className="w-full sm:w-auto h-12 px-8 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 font-bold"
                                >
                                    <ShieldOff size={16} className="mr-2" />
                                    Revoke Verification
                                </Button>
                            ) : (
                                <Button
                                    disabled={verifying}
                                    onClick={() => handleVerify(true)}
                                    className="w-full sm:w-auto h-12 px-8 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-700/20"
                                >
                                    <ShieldCheck size={16} className="mr-2" />
                                    {verifying ? 'Verifying…' : 'Verify User'}
                                </Button>
                            )}
                        </DialogFooter>
                    </DialogContent>
                )}
            </Dialog>

            <StatusDialog
                onOpenChange={(open) => setStatusConfig(prev => ({ ...prev, open }))}
                {...statusConfig}
            />
        </div>
    );
}
