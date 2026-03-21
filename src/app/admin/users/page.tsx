"use client"

import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import AdminDataTable, { type Column } from "@/components/admin/AdminDataTable";
import UserDialog from "@/components/admin/UserDialog";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

interface User {
    id: string
    name: string
    email: string
    role: string
    emailVerified: string | null
    createdAt: string
}

export default function AdminUsersPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    useEffect(() => {
        if (status === "authenticated" && session?.user?.role === "ORGANIZATION") {
            router.push("/admin");
        }
    }, [session, status, router]);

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

    useEffect(() => {
        fetchData();
    }, []);

    const columns: Column<User>[] = [
        {
            header: "User ID",
            key: "id",
            className: "font-mono text-xs text-gray-400"
        },
        {
            header: "Name",
            key: "name",
            className: "font-medium text-white"
        },
        {
            header: "Email",
            key: "email"
        },
        {
            header: "Role",
            key: "role",
            render: (row) => (
                <Badge variant={row.role === 'ADMIN' ? 'default' : 'secondary'} className={row.role === 'ADMIN' ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : ''}>
                    {row.role}
                </Badge>
            )
        },
        {
            header: "Verified",
            key: "emailVerified",
            render: (row) => (
                <Badge variant="outline" className={row.emailVerified ? 'text-green-500 border-green-500/20' : 'text-gray-500 border-gray-500/20'}>
                    {row.emailVerified ? 'Yes' : 'No'}
                </Badge>
            )
        },
        {
            header: "Joined",
            key: "createdAt",
            render: (row) => new Date(row.createdAt).toLocaleDateString()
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
                <Button onClick={() => setIsDialogOpen(true)} className="bg-emerald-700 hover:bg-emerald-600 text-white">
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
                open={isDialogOpen} 
                onOpenChange={setIsDialogOpen} 
                onSuccess={fetchData} 
            />
        </div>
    );
}
