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

export default function ImageCropper({ image, onCropComplete, onCancel, aspect = 4 / 5 }: ImageCropperProps) {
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
            <DialogContent className="max-w-2xl p-0 overflow-hidden border-neutral-800 bg-neutral-950">
                <DialogHeader className="p-6 pb-0 pr-12">
                    <DialogTitle className="text-2xl font-bold text-white flex items-center gap-2">
                        <Scissors size={20} className="text-emerald-500" />
                        Crop Event Poster
                    </DialogTitle>
                    <p className="text-sm text-gray-400 mt-1">Instagram portrait (4:5 · 1080×1350) — drag to reposition and zoom.</p>
                </DialogHeader>

                <div className="px-6 pt-4 space-y-4">
                    <div className="relative w-full h-[380px] bg-black rounded-xl overflow-hidden border border-neutral-800">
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

                    <div className="flex items-center gap-4 py-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 shrink-0">Zoom</span>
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

                <DialogFooter className="px-6 pb-6 pt-4 border-t border-neutral-800 flex items-center">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onCancel}
                        disabled={isProcessing}
                        className="mr-auto h-11 px-6 rounded-xl hover:bg-neutral-900 text-gray-400 hover:text-white transition-colors font-bold"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isProcessing}
                        className="h-11 px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-lg shadow-emerald-600/20"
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
