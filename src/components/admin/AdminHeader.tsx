"use client"

import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, User, Settings } from "lucide-react";

export default function AdminHeader() {
    const { data: session } = authClient.useSession();

    const user = session?.user as any;
    const userName = user?.name || (user?.email ? user.email.split('@')[0] : "Admin");
    const userRole = (user?.role || "Administrator").replace(/_/g, ' ');

    return (
        <header className="h-16 border-b border-neutral-800 bg-neutral-950/50 backdrop-blur-md sticky top-0 z-30 px-8 flex items-center justify-end">
            <div className="flex items-center gap-6">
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
    );
}
