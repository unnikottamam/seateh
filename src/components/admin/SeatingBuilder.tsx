"use client"

import * as React from 'react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Armchair, Eraser, Grid3X3, Plus, Lock, Layers, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, rowToLabel } from "@/lib/utils";
import { Select } from "@/components/ui/select";
import { StatusDialog } from "@/components/ui/StatusDialog";
import { NumericInput } from "@/components/ui/NumericInput";

export interface SectionSubType {
    label: string        // e.g. "Adult (16+)", "Child (5-15)", "Lap Child (Under 5)"
    ageHint?: string     // e.g. "Ages 16 and above" — shown as hint in UI
    price: number        // Price charged for this category (overrides seat.price)
    requiresSeat: boolean // false = lap child, no seat needed
}

export interface SeatingSection {
    name: string
    price: number
    color: string
    hasSubTypes?: boolean   // legacy
    subTypes?: SectionSubType[]  // legacy
    categoryPricing?: Record<string, { price: number; enabled: boolean }>
}

export interface Seat {
    row: number
    col: number
    level: string
    type: string
    status: 'ACTIVE' | 'GAP' | 'SOLD' | 'LOCKED'
}

export interface BookedSeat extends Seat {
    id: string
}

export interface SeatingBuilderProps {
    seatingMap: Seat[]
    onChange: (map: Seat[]) => void
    rows?: number
    cols?: number
    sections?: SeatingSection[]
    bookedSeats?: BookedSeat[]
}

// Using shared rowToLabel from @/lib/utils

export default function SeatingBuilder({
    seatingMap,
    onChange,
    rows: initialRows = 10,
    cols: initialCols = 15,
    sections = [
        { name: 'VIP', price: 100, color: '#f59e0b' },
        { name: 'Regular', price: 50, color: '#2563eb' }
    ],
    bookedSeats = [],
}: SeatingBuilderProps) {
    const [grid, setGrid] = useState<Seat[]>([]);
    const [rows, setRows] = useState(() =>
        seatingMap.length ? Math.max(...seatingMap.map(s => s.row)) : initialRows
    );
    const [cols, setCols] = useState(() =>
        seatingMap.length ? Math.max(...seatingMap.map(s => s.col)) : initialCols
    );
    const [tool, setTool] = useState(sections[0]?.name || 'Regular');
    const [levels, setLevels] = useState<string[]>(() => {
        if (!seatingMap.length) return ['Main Floor'];
        const unique = Array.from(new Set(seatingMap.map(s => s.level))).filter(Boolean) as string[];
        return unique.length ? unique : ['Main Floor'];
    });
    const [currentLevel, setCurrentLevel] = useState<string>(() => {
        if (!seatingMap.length) return 'Main Floor';
        const unique = Array.from(new Set(seatingMap.map(s => s.level))).filter(Boolean) as string[];
        return unique.length ? unique[0] : 'Main Floor';
    });

    // Build lookup structures for booked/locked seats.
    const { bookedSet, bookedMap } = useMemo(() => {
        const set = new Set<string>();
        const map: Record<string, BookedSeat> = {};
        for (const s of bookedSeats) {
            const levelKey = `${s.row}-${s.col}-${s.level}`;
            const noLevelKey = `${s.row}-${s.col}`;
            set.add(levelKey);
            set.add(noLevelKey);
            map[levelKey] = s;
            map[noLevelKey] = s;
        }
        return { bookedSet: set, bookedMap: map };
    }, [bookedSeats]);

    // Multi-selection state
    const [lastClicked, setLastClicked] = useState<{ row: number; col: number } | null>(null);
    const [isMouseDown, setIsMouseDown] = useState(false);

    // Fast cell lookup by position for the current level
    const gridByPos = useMemo(() => {
        const map: Record<string, Seat> = {};
        grid.forEach(s => { map[`${s.row}-${s.col}`] = s; });
        return map;
    }, [grid]);

    // Status Dialog for adding level
    const [promptOpen, setPromptOpen] = useState(false);
    const [newLevelName, setNewLevelName] = useState("");

    // Level rename / delete state
    const [renamePromptOpen, setRenamePromptOpen] = useState(false);
    const [renameLevelValue, setRenameLevelValue] = useState("");

    const isFirstLevel = levels.indexOf(currentLevel) === 0;
    const currentLevelHasSeats = seatingMap.some(s => s.level === currentLevel && s.status === 'ACTIVE');

    useEffect(() => {
        const newGrid: Seat[] = [];
        for (let r = 1; r <= rows; r++) {
            for (let c = 1; c <= cols; c++) {
                const existing = seatingMap.find(s => s.row === r && s.col === c && s.level === currentLevel);
                newGrid.push(existing || {
                    row: r,
                    col: c,
                    level: currentLevel,
                    type: sections[0]?.name || 'Regular',
                    status: 'GAP'
                });
            }
        }
        setGrid(newGrid);
    }, [rows, cols, currentLevel, seatingMap, sections]);

    const applyToolToCells = useCallback((cellsToUpdate: { row: number; col: number }[]) => {
        setGrid(prev => {
            const next = prev.map(cell => {
                const update = cellsToUpdate.find(u => u.row === cell.row && u.col === cell.col);
                if (update) {
                    const levelKey = `${cell.row}-${cell.col}-${cell.level}`;
                    const noLevelKey = `${cell.row}-${cell.col}`;
                    if (bookedSet.has(levelKey) || bookedSet.has(noLevelKey)) return cell;

                    if (tool === 'GAP') return { ...cell, status: 'GAP' as const };
                    return { ...cell, status: 'ACTIVE' as const, type: tool, level: currentLevel };
                }
                return cell;
            });

            const otherLevels = seatingMap.filter(s => s.level !== currentLevel);
            const currentActive = next.filter(s => s.status === 'ACTIVE');
            onChange([...otherLevels, ...currentActive]);

            return next;
        });
    }, [tool, currentLevel, onChange, seatingMap, bookedSet]);

    const handleCellAction = (row: number, col: number, shiftKey = false) => {
        if (shiftKey && lastClicked) {
            const rStart = Math.min(lastClicked.row, row);
            const rEnd = Math.max(lastClicked.row, row);
            const cStart = Math.min(lastClicked.col, col);
            const cEnd = Math.max(lastClicked.col, col);

            const range: { row: number; col: number }[] = [];
            for (let r = rStart; r <= rEnd; r++) {
                for (let c = cStart; c <= cEnd; c++) {
                    range.push({ row: r, col: c });
                }
            }
            applyToolToCells(range);
        } else {
            applyToolToCells([{ row, col }]);
        }
        setLastClicked({ row, col });
    };

    const handleAddLevel = () => {
        if (newLevelName && !levels.includes(newLevelName)) {
            setLevels([...levels, newLevelName]);
            setCurrentLevel(newLevelName);
            setNewLevelName("");
            setPromptOpen(false);
        }
    };

    const handleRenameLevel = () => {
        const trimmed = renameLevelValue.trim();
        if (!trimmed || trimmed === currentLevel) { setRenamePromptOpen(false); return; }
        if (levels.includes(trimmed)) return; // name already taken
        setLevels(prev => prev.map(l => l === currentLevel ? trimmed : l));
        onChange(seatingMap.map(s => s.level === currentLevel ? { ...s, level: trimmed } : s));
        setCurrentLevel(trimmed);
        setRenamePromptOpen(false);
        setRenameLevelValue("");
    };

    const handleDeleteLevel = () => {
        if (isFirstLevel || currentLevelHasSeats) return;
        const newLevels = levels.filter(l => l !== currentLevel);
        onChange(seatingMap.filter(s => s.level !== currentLevel));
        setLevels(newLevels);
        setCurrentLevel(newLevels[0]);
    };

    const getSeatColor = (type: string, status: string) => {
        if (status === 'GAP') return 'bg-neutral-900/40 hover:bg-neutral-800 text-neutral-700';
        return 'hover:opacity-80';
    };

    const getSeatStyle = (type: string, status: string): React.CSSProperties => {
        if (status === 'GAP') return {};
        const section = sections.find(s => s.name === type);
        return section ? { backgroundColor: section.color, borderColor: 'rgba(255,255,255,0.2)' } : {};
    };

    return (
        <div className="space-y-6" onMouseUp={() => setIsMouseDown(false)}>
            <div className="flex flex-wrap items-center gap-4 p-4 bg-neutral-900 border border-neutral-800 rounded-2xl md:flex-nowrap shadow-xl">
                <div className="flex items-center gap-2 pr-4 border-r border-neutral-800 shrink-0">
                    <Grid3X3 size={16} className="text-gray-500" />
                    <NumericInput
                        value={rows}
                        onChange={setRows}
                        min={1}
                        max={50}
                        className="w-24 h-8 !bg-neutral-800 border-none"
                    />
                    <span className="text-gray-600">x</span>
                    <NumericInput
                        value={cols}
                        onChange={setCols}
                        min={1}
                        max={50}
                        className="w-24 h-8 !bg-neutral-800 border-none"
                    />
                </div>

                <div className="flex gap-1 bg-neutral-800 p-1 rounded-xl shrink-0 overflow-x-auto no-scrollbar">
                    {sections.map(section => (
                        <Button
                            key={section.name}
                            size="sm"
                            onClick={() => setTool(section.name)}
                            className={cn(
                                "h-8 rounded-lg text-[10px] font-black uppercase tracking-tighter gap-2 shrink-0 transition-all px-3",
                                tool === section.name ? "text-white" : "text-gray-500 hover:text-gray-300 bg-transparent"
                            )}
                            style={tool === section.name ? { backgroundColor: section.color } : {}}
                        >
                            <Armchair size={12} /> {section.name}
                        </Button>
                    ))}
                    <Button
                        size="sm"
                        variant={tool === 'GAP' ? 'secondary' : 'ghost'}
                        onClick={() => setTool('GAP')}
                        className={cn(
                            "h-8 rounded-lg text-[10px] font-black uppercase tracking-tighter gap-2 shrink-0 transition-all",
                            tool === 'GAP' ? "bg-neutral-700 text-white" : "text-gray-500 hover:text-gray-300"
                        )}
                    >
                        <Eraser size={12} /> Aisle/Gap
                    </Button>
                </div>

                <div className="flex items-center gap-2 ml-auto shrink-0">
                    <Layers size={16} className="text-gray-500" />
                    <Select
                        value={currentLevel}
                        onValueChange={setCurrentLevel}
                        options={levels.map(l => ({ label: l, value: l }))}
                        className="w-40 h-10"
                    />
                    <Button
                        size="sm"
                        variant="ghost"
                        title="Rename level"
                        onClick={() => { setRenameLevelValue(currentLevel); setRenamePromptOpen(true); }}
                        className="h-10 w-10 rounded-xl bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-gray-400 hover:text-white transition-all active:scale-95"
                    >
                        <Pencil size={14} />
                    </Button>
                    {!isFirstLevel && (
                        <Button
                            size="sm"
                            variant="ghost"
                            title={currentLevelHasSeats ? "Cannot delete: level has seats" : "Delete level"}
                            onClick={handleDeleteLevel}
                            disabled={currentLevelHasSeats}
                            className="h-10 w-10 rounded-xl bg-neutral-800 border border-neutral-700 hover:bg-red-500/10 hover:border-red-500/30 text-red-500/50 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95"
                        >
                            <Trash2 size={14} />
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setPromptOpen(true)}
                        className="h-10 rounded-xl px-4 text-xs font-black uppercase tracking-widest bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-white gap-2 transition-all active:scale-95"
                    >
                        <Plus size={14} /> Level
                    </Button>
                </div>
            </div>

            <div
                className="overflow-auto min-h-[550px] flex-1 border border-neutral-800 rounded-3xl p-8 bg-black/40 backdrop-blur-sm shadow-inner relative select-none"
                onMouseLeave={() => setIsMouseDown(false)}
            >
                <div className="w-fit">
                    {/* Column number header */}
                    <div className="flex items-center gap-1.5 mb-1">
                        <div className="w-6 shrink-0" /> {/* spacer for row labels */}
                        {Array.from({ length: cols }, (_, cIdx) => (
                            <div key={cIdx} className="w-6 h-4 text-center text-[8px] text-gray-600 font-bold tabular-nums leading-4 shrink-0">
                                {cIdx + 1}
                            </div>
                        ))}
                    </div>

                    {/* Rows */}
                    {Array.from({ length: rows }, (_, rIdx) => {
                        const rowNum = rIdx + 1;
                        return (
                            <div key={rIdx} className="flex items-center gap-1.5 mb-1.5">
                                {/* Row label */}
                                <div className="w-6 h-6 text-center text-[8px] text-gray-500 font-black leading-6 shrink-0">
                                    {rowToLabel(rowNum)}
                                </div>
                                {/* Cells */}
                                {Array.from({ length: cols }, (_, cIdx) => {
                                    const colNum = cIdx + 1;
                                    const cell = gridByPos[`${rowNum}-${colNum}`];
                                    if (!cell) return <div key={cIdx} className="w-6 h-6 shrink-0" />;

                                    const levelKey = `${cell.row}-${cell.col}-${cell.level}`;
                                    const noLevelKey = `${cell.row}-${cell.col}`;
                                    const bookedInfo = bookedMap[levelKey] || bookedMap[noLevelKey];
                                    const isBooked = !!bookedInfo;
                                    const seatLabel = `${rowToLabel(cell.row)}-${cell.col}`;

                                    if (isBooked) {
                                        const statusLabel = bookedInfo.status === 'SOLD' ? 'Sold' : 'Locked';
                                        const borderColor = bookedInfo.status === 'SOLD' ? '#ef4444' : '#f59e0b';
                                        return (
                                            <button
                                                key={colNum}
                                                disabled
                                                title={`${seatLabel} — ${statusLabel}, cannot be changed`}
                                                style={{ borderColor, backgroundColor: 'rgba(239,68,68,0.12)' }}
                                                className="w-6 h-6 rounded-md flex items-center justify-center border cursor-not-allowed opacity-80 shrink-0"
                                            >
                                                <Lock size={9} className="text-red-400" strokeWidth={3} />
                                            </button>
                                        );
                                    }

                                    return (
                                        <button
                                            key={colNum}
                                            onMouseDown={(e) => {
                                                setIsMouseDown(true);
                                                handleCellAction(cell.row, cell.col, e.shiftKey);
                                            }}
                                            onMouseEnter={() => {
                                                if (isMouseDown) handleCellAction(cell.row, cell.col);
                                            }}
                                            style={getSeatStyle(cell.type, cell.status)}
                                            title={seatLabel}
                                            className={cn(
                                                "w-6 h-6 rounded-md flex items-center justify-center transition-all group border border-transparent hover:scale-110 active:scale-95 duration-75 shrink-0",
                                                "focus:outline-none focus:ring-2 focus:ring-white/20 focus:z-10",
                                                getSeatColor(cell.type, cell.status)
                                            )}
                                        >
                                            {cell.status === 'ACTIVE' ? (
                                                <Armchair size={12} strokeWidth={3} />
                                            ) : (
                                                <span className="text-[6px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {seatLabel}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>

                <div className="absolute top-4 right-4 text-[10px] text-gray-600 font-medium flex gap-4 uppercase tracking-tighter">
                    <span>Shift + Click for Range</span>
                    <span>Click & Drag to Paint</span>
                </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-gray-500 px-4 py-2 bg-neutral-900/30 rounded-xl border border-neutral-800 uppercase tracking-widest font-black italic">
                <span>Stage Side</span>
                <div className="flex flex-wrap gap-6 justify-end">
                    {sections.map(section => (
                        <span key={section.name} className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded shadow-sm" style={{ backgroundColor: section.color }}></div>
                            {section.name} (${section.price})
                        </span>
                    ))}
                    <span className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-neutral-800"></div>
                        Aisle
                    </span>
                    {bookedSeats.length > 0 && (
                        <span className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded bg-red-500/20 border border-red-500/60 flex items-center justify-center">
                                <Lock size={7} className="text-red-400" />
                            </div>
                            Booked/Locked
                        </span>
                    )}
                </div>
            </div>

            <StatusDialog
                open={promptOpen}
                onOpenChange={setPromptOpen}
                type="info"
                title="Add New Level"
                description="Enter a name for the new level (e.g. Balcony, Box Seats)."
                showInput={true}
                inputPlaceholder="Level Name"
                inputValue={newLevelName}
                onInputChange={setNewLevelName}
                onConfirm={handleAddLevel}
                confirmLabel="Add Level"
            />
            <StatusDialog
                open={renamePromptOpen}
                onOpenChange={setRenamePromptOpen}
                type="info"
                title="Rename Level"
                description={`Rename "${currentLevel}" to a new name. All seats on this level will be updated.`}
                showInput={true}
                inputPlaceholder="New Level Name"
                inputValue={renameLevelValue}
                onInputChange={setRenameLevelValue}
                onConfirm={handleRenameLevel}
                confirmLabel="Rename"
            />
        </div>
    );
}
