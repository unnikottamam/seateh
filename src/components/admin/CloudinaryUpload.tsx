"use client"

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import Image from 'next/image';

interface CloudinaryUploadProps {
    value?: string;
    onChange: (url: string) => void;
    onRemove: () => void;
}

export default function CloudinaryUpload({ value, onChange, onRemove }: CloudinaryUploadProps) {
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const onUploadClick = () => {
        if (isUploading) return;
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Check file size (5MB limit)
        if (file.size > 5 * 1024 * 1024) {
            alert("File size exceeds 5MB limit.");
            event.target.value = '';
            return;
        }

        try {
            setIsUploading(true);
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.details || errorData.error || 'Upload failed');
            }

            const result = await response.json();
            
            // Result should contain secure_url from Cloudinary
            if (result.secure_url) {
                onChange(result.secure_url);
            } else {
                throw new Error("No URL returned from upload");
            }
        } catch (error: any) {
            console.error('Upload component error:', error);
            alert(`Upload failed: ${error.message}. Make sure CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are set in .env.local.`);
        } finally {
            setIsUploading(false);
            // Reset input so the same file can be selected again
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    return (
        <div className="space-y-4">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
            />
            
            {value ? (
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 shadow-inner group">
                    <Image
                        fill
                        src={value}
                        alt="Event poster"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button 
                            type="button" 
                            variant="destructive" 
                            size="icon" 
                            onClick={(e) => {
                                e.stopPropagation();
                                onRemove();
                            }}
                            className="w-10 h-10 rounded-full shadow-lg"
                        >
                            <X size={18} />
                        </Button>
                    </div>
                </div>
            ) : (
                <div 
                    onClick={onUploadClick}
                    className={`
                        relative w-full aspect-video rounded-2xl border-2 border-dashed 
                        flex flex-col items-center justify-center gap-3 cursor-pointer
                        transition-all duration-300 group
                        ${isUploading 
                            ? "border-neutral-900 bg-neutral-950/50 cursor-not-allowed"
                            : "border-neutral-800 bg-neutral-900/50 hover:border-emerald-500/50 hover:bg-emerald-500/5"}
                    `}
                >
                    {isUploading ? (
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 size={24} className="animate-spin text-emerald-500" />
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Uploading to Cloudinary...</p>
                        </div>
                    ) : (
                        <>
                            <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 transition-transform group-hover:scale-110">
                                <ImagePlus size={24} />
                            </div>
                            <div className="text-center">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Select Event Poster</p>
                                <p className="text-[10px] font-medium text-gray-500 mt-1 uppercase">PNG, JPG, WebP up to 5MB</p>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
