"use client"

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import {
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { LogOut, User, Settings, Bell, Search } from "lucide-react";

export default function AdminHeader() {
    const { data: session } = useSession();

    return (
        <header className="h-16 border-b border-neutral-800 bg-neutral-950/50 backdrop-blur-md sticky top-0 z-30 px-8 flex items-center justify-between">
            <div className="flex items-center gap-4 bg-neutral-900 border border-neutral-800 rounded-full px-4 py-1.5 w-96">
                <Search size={16} className="text-gray-500" />
                <input
                    type="text"
                    placeholder="Search anything..."
                    className="bg-transparent border-none text-sm outline-none w-full text-gray-300 placeholder:text-gray-600"
                />
            </div>

            <div className="flex items-center gap-6">
                <button className="text-gray-400 hover:text-white transition-colors relative">
                    <Bell size={20} />
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-600 rounded-full border-2 border-neutral-950"></span>
                </button>

                <div className="h-8 w-px bg-neutral-800"></div>

                <DropdownMenu trigger={
                    <div className="flex items-center gap-3 group">
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors">
                                {session?.user?.name || "Admin"}
                            </p>
                            <p className="text-[10px] text-gray-500 uppercase tracking-tighter">
                                {session?.user?.role || "Administrator"}
                            </p>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500/20 to-purple-500/20 border border-neutral-800 flex items-center justify-center text-blue-500 font-bold group-hover:border-blue-500/50 transition-all">
                            {(session?.user?.name || "A").charAt(0)}
                        </div>
                    </div>
                }>
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <Link href="/admin/profile">
                        <DropdownMenuItem>
                            <User className="mr-2 h-4 w-4" />
                            <span>Profile</span>
                        </DropdownMenuItem>
                    </Link>
                    <Link href="/admin/settings">
                        <DropdownMenuItem>
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                        </DropdownMenuItem>
                    </Link>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        onClick={() => signOut({ callbackUrl: '/' })}
                        className="text-red-400 hover:text-red-400 hover:bg-red-400/10 focus:bg-red-400/10"
                    >
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Log out</span>
                    </DropdownMenuItem>
                </DropdownMenu>
            </div>
        </header>
    );
}
