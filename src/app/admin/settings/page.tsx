"use client"

import { Settings as SettingsIcon, Bell, Lock, Globe } from "lucide-react";

export default function SettingsPage() {
    const sections = [
        { title: 'General', icon: Globe, desc: 'Change your site language and timezone.' },
        { title: 'Security', icon: Lock, desc: 'Manage passwords and authentication methods.' },
        { title: 'Notifications', icon: Bell, desc: 'Configure email and system alerts.' },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-10 pb-10">
            <div className="flex flex-col gap-1">
                <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent">
                    System Settings
                </h1>
                <p className="text-gray-500 font-medium">
                    Customize your administrative experience and security.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sections.map((section) => (
                    <div key={section.title} className="group p-8 bg-neutral-900 border border-neutral-800 rounded-3xl hover:border-emerald-500/40 hover:bg-neutral-800/50 transition-all duration-300 cursor-pointer">
                        <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 w-fit mb-6 group-hover:scale-110 transition-transform">
                            <section.icon size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">{section.title}</h3>
                        <p className="text-sm text-gray-500 leading-relaxed">{section.desc}</p>
                    </div>
                ))}
            </div>

            <div className="p-10 bg-neutral-900 border border-neutral-800 rounded-[40px] flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-20 h-20 bg-neutral-800 rounded-full flex items-center justify-center text-gray-500 animate-pulse">
                    <SettingsIcon size={40} />
                </div>
                <h2 className="text-2xl font-bold text-gray-300">Advanced Configuration Coming Soon</h2>
                <p className="text-gray-500 max-w-md italic">
                    We are currently building out the full settings suite. Check back in the next version for more control.
                </p>
            </div>
        </div>
    );
}
