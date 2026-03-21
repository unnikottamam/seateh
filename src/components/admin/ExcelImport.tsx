"use client"

import * as React from 'react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { type Seat } from "./SeatingBuilder";

export interface ExcelImportProps {
    onImport: (seats: Seat[]) => void
}

export default function ExcelImport({ onImport }: ExcelImportProps) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<{ type: 'info' | 'success' | 'error' | '', message: string }>({ type: '', message: '' });

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        setStatus({ type: 'info', message: 'Parsing file...' });

        const reader = new FileReader();
        reader.onload = (evt: ProgressEvent<FileReader>) => {
            try {
                const bstr = evt.target?.result;
                if (!bstr) throw new Error("Could not read file content.");
                
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws) as any[];

                // Expected columns: Level, Row, Col, Type (VIP/Regular)
                const seatingMap: Seat[] = data.map((item: any) => ({
                    level: item.Level || 'Main Floor',
                    row: parseInt(item.Row),
                    col: parseInt(item.Col),
                    type: (item.Type || 'Regular').toUpperCase(),
                    status: 'ACTIVE' as const
                })).filter(item => !isNaN(item.row) && !isNaN(item.col));

                if (seatingMap.length === 0) {
                    throw new Error("No valid seating data found. Ensure columns are: Level, Row, Col, Type.");
                }

                setStatus({ type: 'success', message: `Imported ${seatingMap.length} seats successfully!` });
                onImport(seatingMap);
            } catch (err: any) {
                console.error(err);
                setStatus({ type: 'error', message: err.message || 'Failed to parse Excel file.' });
            } finally {
                setLoading(false);
            }
        };
        reader.readAsBinaryString(file);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-neutral-800 rounded-2xl p-8 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all group relative cursor-pointer">
                <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    disabled={loading}
                />
                <div className="p-4 bg-emerald-500/10 rounded-full text-emerald-500 mb-4 group-hover:scale-110 transition-transform">
                    <FileSpreadsheet size={32} />
                </div>
                <h3 className="text-sm font-bold text-white mb-1">Import from Excel</h3>
                <p className="text-xs text-gray-500 text-center max-w-[200px]">
                    Drag and drop or click to upload .xlsx or .csv files
                </p>

                {loading && (
                    <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm rounded-2xl flex items-center justify-center z-20">
                        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                )}
            </div>

            {status.message && (
                <div className={cn(
                    "flex items-center gap-3 p-3 rounded-xl text-xs font-medium border",
                    status.type === 'error' ? "bg-red-500/10 border-red-500/20 text-red-400" :
                        status.type === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                            "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                )}>
                    {status.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                    {status.message}
                </div>
            )}

            <p className="text-[10px] text-gray-500 text-center">
                Required columns: <code className="text-gray-300">Level, Row, Col, Type</code>
            </p>
        </div>
    );
}
