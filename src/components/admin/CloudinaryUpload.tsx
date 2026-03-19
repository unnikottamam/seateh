"use client"

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ImagePlus, X, Loader2, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import ImageCropper from './ImageCropper';

interface CloudinaryUploadProps {
    value?: string;
    onChange: (url: string) => void;
    onRemove: () => void;
}

export default function CloudinaryUpload({ value, onChange, onRemove }: CloudinaryUploadProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [imageToCrop, setImageToCrop] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const onUploadClick = () => {
        if (isUploading) return;
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Check file size (2MB limit)
        if (file.size > 2 * 1024 * 1024) {
            alert("File size exceeds 2MB limit.");
            event.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            setImageToCrop(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleDelete = async (urlToDelete: string) => {
        try {
            console.log('Attempting to delete image:', urlToDelete);
            const response = await fetch('/api/upload', {
                method: 'DELETE',
                body: JSON.stringify({ url: urlToDelete }),
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Delete failed:', errorData.details || errorData.error);
            } else {
                console.log('Successfully deleted image from Cloudinary');
            }
        } catch (error) {
            console.error('Error deleting previous image:', error);
        }
    };

    const handleCropComplete = async (croppedBlob: Blob) => {
        const oldUrl = value;
        try {
            setImageToCrop(null);
            setIsUploading(true);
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
                onChange(result.secure_url);
                // If there was an old image, delete it from Cloudinary
                if (oldUrl) {
                    await handleDelete(oldUrl);
                }
            } else {
                throw new Error("No URL returned from upload");
            }
        } catch (error: any) {
            console.error('Upload component error:', error);
            alert(`Upload failed: ${error.message}`);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleReplace = () => {
        onUploadClick();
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
                            variant="secondary" 
                            onClick={(e) => {
                                e.stopPropagation();
                                handleReplace();
                            }}
                            className="rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-widest bg-white text-black hover:bg-gray-200 shadow-lg border-none"
                        >
                            <RefreshCw size={14} className="mr-2" />
                            Replace Image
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
                                <p className="text-[10px] font-medium text-gray-500 mt-1 uppercase">PNG, JPG, WebP up to 2MB</p>
                            </div>
                        </>
                    )}
                </div>
            )}

            {imageToCrop && (
                <ImageCropper
                    image={imageToCrop}
                    onCropComplete={handleCropComplete}
                    onCancel={() => setImageToCrop(null)}
                />
            )}
        </div>
    );
}
