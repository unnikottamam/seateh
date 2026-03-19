"use client"

import React, { useState, useCallback } from 'react'
import Cropper, { Area, Point } from 'react-easy-crop'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Loader2, Scissors } from 'lucide-react'
import getCroppedImg from '@/lib/cropImage'

interface ImageCropperProps {
    image: string
    onCropComplete: (croppedImage: Blob) => void
    onCancel: () => void
    aspect?: number
}

export default function ImageCropper({ image, onCropComplete, onCancel, aspect = 16 / 9 }: ImageCropperProps) {
    const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)

    const onCropChange = useCallback((crop: Point) => {
        setCrop(crop)
    }, [])

    const onZoomChange = useCallback((zoom: number) => {
        setZoom(zoom)
    }, [])

    const onCropCompleteInternal = useCallback((_showedArea: Area, croppedAreaPixels: Area) => {
        setCroppedAreaPixels(croppedAreaPixels)
    }, [])

    const handleConfirm = async () => {
        if (!croppedAreaPixels) return

        try {
            setIsProcessing(true)
            const croppedImage = await getCroppedImg(image, croppedAreaPixels)
            onCropComplete(croppedImage)
        } catch (e) {
            console.error(e)
            alert('Failed to crop image')
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <Dialog open={true} onOpenChange={(open) => !open && onCancel()}>
            <DialogContent className="max-w-2xl bg-neutral-900 border-neutral-800">
                <DialogHeader>
                    <DialogTitle className="text-white flex items-center gap-2 uppercase tracking-widest text-sm font-black">
                        <Scissors size={18} className="text-emerald-500" />
                        Crop Event Poster
                    </DialogTitle>
                </DialogHeader>
                
                <div className="relative w-full h-[400px] bg-neutral-950 rounded-xl overflow-hidden mt-4 border border-neutral-800/50">
                    <Cropper
                        image={image}
                        crop={crop}
                        zoom={zoom}
                        aspect={aspect}
                        onCropChange={onCropChange}
                        onCropComplete={onCropCompleteInternal}
                        onZoomChange={onZoomChange}
                    />
                </div>

                <div className="mt-6 flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Zoom</span>
                        <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            aria-labelledby="Zoom"
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                        />
                    </div>
                </div>

                <DialogFooter className="mt-6 gap-3">
                    <Button 
                        type="button" 
                        variant="ghost" 
                        onClick={onCancel}
                        disabled={isProcessing}
                        className="rounded-xl px-6 text-[10px] font-black uppercase tracking-widest border border-neutral-800 hover:bg-neutral-800"
                    >
                        Cancel
                    </Button>
                    <Button 
                        type="button" 
                        onClick={handleConfirm}
                        disabled={isProcessing}
                        className="rounded-xl px-6 text-[10px] font-black uppercase tracking-widest bg-emerald-500 hover:bg-emerald-600 text-black shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                    >
                        {isProcessing ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            'Confirm Crop'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
