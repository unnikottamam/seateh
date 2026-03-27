"use client"

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ImagePlus, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import Image from 'next/image';
import ImageCropper from './ImageCropper';

interface CloudinaryUploadProps {
    value?: string;
    onChange: (url: string) => void;
    onRemove: () => void;
}

export default function CloudinaryUpload({ value, onChange, onRemove }: CloudinaryUploadProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [isReplacing, setIsReplacing] = useState(false);
    const [imageToCrop, setImageToCrop] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const onUploadClick = () => {
        if (isUploading || isReplacing) return;
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            alert("File size exceeds 2MB limit.");
            event.target.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = () => { setImageToCrop(reader.result as string); };
        reader.readAsDataURL(file);
    };

    const deleteFromCloudinary = async (urlToDelete: string) => {
        try {
            const response = await fetch('/api/upload', {
                method: 'DELETE',
                body: JSON.stringify({ url: urlToDelete }),
                headers: { 'Content-Type': 'application/json' },
            });
            if (!response.ok) {
                const errorData = await response.json();
                console.error('Delete failed:', errorData.details || errorData.error);
            }
        } catch (error) {
            console.error('Error deleting image:', error);
        }
    };

    const handleDeleteImage = () => {
        if (!value || isReplacing) return;
        const urlToDelete = value;
        onRemove(); // clear form state immediately — no race with Save button
        deleteFromCloudinary(urlToDelete); // clean up Cloudinary in background
    };

    const handleCropComplete = async (croppedBlob: Blob) => {
        const oldUrl = value;
        const isReplace = !!oldUrl;
        try {
            setImageToCrop(null);
            if (isReplace) {
                setIsReplacing(true);
            } else {
                setIsUploading(true);
            }

            const formData = new FormData();
            formData.append('file', croppedBlob, 'poster.jpg');

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.details || errorData.error || 'Upload failed');
            }

            const result = await response.json();

            if (result.secure_url) {
                // Show new image immediately
                onChange(result.secure_url);
                // Delete old image in background — no await
                if (oldUrl) {
                    deleteFromCloudinary(oldUrl);
                }
            } else {
                throw new Error("No URL returned from upload");
            }
        } catch (error: any) {
            console.error('Upload component error:', error);
            alert(`Upload failed: ${error.message}`);
        } finally {
            setIsReplacing(false);
            setIsUploading(false);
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
                <div className="relative aspect-[4/5] w-full max-w-xs mx-auto rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 shadow-inner group">
                    <Image
                        fill
                        src={value}
                        alt="Event poster"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Uploading replacement — always visible */}
                    {isReplacing && (
                        <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3 z-10">
                            <Loader2 size={28} className="animate-spin text-emerald-500" />
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Uploading...</p>
                        </div>
                    )}

                    {/* Hover actions — hidden while replacing */}
                    {!isReplacing && (
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 z-10">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={(e) => { e.stopPropagation(); onUploadClick(); }}
                                className="rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-widest bg-white text-black hover:bg-gray-200 shadow-lg border-none"
                            >
                                <RefreshCw size={14} className="mr-2" />
                                Replace
                            </Button>
                            <Button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDeleteImage(); }}
                                className="rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-widest bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 shadow-lg"
                            >
                                <Trash2 size={14} className="mr-2" />
                                Delete
                            </Button>
                        </div>
                    )}
                </div>
            ) : (
                <div
                    onClick={onUploadClick}
                    className={`
                        relative w-full max-w-xs mx-auto aspect-[4/5] rounded-2xl border-2 border-dashed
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
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Uploading...</p>
                        </div>
                    ) : (
                        <>
                            <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 transition-transform group-hover:scale-110">
                                <ImagePlus size={24} />
                            </div>
                            <div className="text-center">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Select Event Poster</p>
                                <p className="text-[10px] font-medium text-gray-500 mt-1 uppercase">PNG, JPG, WebP up to 2MB</p>
                            </div>
                        </>
                    )}
                </div>
            )}

            {imageToCrop && (
                <ImageCropper
                    image={imageToCrop}
                    aspect={4 / 5}
                    onCropComplete={handleCropComplete}
                    onCancel={() => setImageToCrop(null)}
                />
            )}
        </div>
    );
}
