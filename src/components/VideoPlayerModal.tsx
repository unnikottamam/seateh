"use client"

import { useState } from 'react';
import {
    Dialog,
    DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Play, X } from 'lucide-react';

interface VideoPlayerModalProps {
    videoUrl: string;
}

export default function VideoPlayerModal({ videoUrl }: VideoPlayerModalProps) {
    const [isOpen, setIsOpen] = useState(false);

    // Extract YouTube ID
    const getYouTubeId = (url: string) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const videoId = getYouTubeId(videoUrl);

    if (!videoId) return null;

    return (
        <>
            <Button
                variant="outline"
                onClick={() => setIsOpen(true)}
                className="group relative flex items-center gap-3 px-2 h-12 bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 rounded-2xl transition-all duration-300"
            >
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500 text-black group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-emerald-500/20">
                    <Play size={14} fill="currentColor" className="ml-0.5" />
                </div>
                <span className="text-sm font-black uppercase tracking-widest text-white italic">Play Video</span>
            </Button>

            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent
                    onOpenChange={setIsOpen}
                    className="sm:max-w-[900px] p-0 overflow-hidden border-white/10 bg-black/95 backdrop-blur-xl"
                >
                    <div className="relative aspect-video w-full bg-black">
                        <iframe
                            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                            title="YouTube video player"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="absolute inset-0 w-full h-full border-0"
                        />
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
