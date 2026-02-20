"use client"

import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import AdminDataTable from "@/components/admin/AdminDataTable";

export default function AdminUsersPage() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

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

    const columns = [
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
                <Badge variant={row.role === 'ADMIN' ? 'default' : 'secondary'} className={row.role === 'ADMIN' ? 'bg-purple-500/10 text-purple-500 hover:bg-purple-500/20' : ''}>
                    {row.role}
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
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Users</h1>
                <p className="text-muted-foreground">Manage system users and their roles.</p>
            </div>

            <AdminDataTable
                columns={columns}
                data={users}
                searchKey="name"
                pageSize={10}
            />
        </div>
    );
}
