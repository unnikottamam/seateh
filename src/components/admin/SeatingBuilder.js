"use client"

import { useState, useEffect, useCallback } from 'react';
import { Armchair, Eraser, Crown, Layers, Grid3X3, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatusDialog } from "@/components/ui/StatusDialog";
import { NumericInput } from "@/components/ui/NumericInput";

export default function SeatingBuilder({
    seatingMap,
    onChange,
    rows: initialRows = 10,
    cols: initialCols = 15,
    sections = [
        { name: 'VIP', price: 100, color: '#f59e0b' },
        { name: 'Regular', price: 50, color: '#2563eb' }
    ]
}) {
    const [grid, setGrid] = useState([]);
    const [rows, setRows] = useState(initialRows);
    const [cols, setCols] = useState(initialCols);
    const [tool, setTool] = useState(sections[0]?.name || 'Regular'); // Use first section as default tool
    const [currentLevel, setCurrentLevel] = useState('Main Floor');
    const [levels, setLevels] = useState(['Main Floor']);

    // Multi-selection state
    const [lastClicked, setLastClicked] = useState(null);
    const [isMouseDown, setIsMouseDown] = useState(false);

    // Status Dialog for adding level
    const [promptOpen, setPromptOpen] = useState(false);
    const [newLevelName, setNewLevelName] = useState("");

    useEffect(() => {
        const newGrid = [];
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

    const applyToolToCells = useCallback((cellsToUpdate) => {
        setGrid(prev => {
            const next = prev.map(cell => {
                const update = cellsToUpdate.find(u => u.row === cell.row && u.col === cell.col);
                if (update) {
                    if (tool === 'GAP') return { ...cell, status: 'GAP' };
                    return { ...cell, status: 'ACTIVE', type: tool, level: currentLevel };
                }
                return cell;
            });

            // Trigger onChange with the new full state
            const otherLevels = seatingMap.filter(s => s.level !== currentLevel);
            const currentActive = next.filter(s => s.status === 'ACTIVE');
            onChange([...otherLevels, ...currentActive]);

            return next;
        });
    }, [tool, currentLevel, onChange, seatingMap]);

    const handleCellAction = (row, col, shiftKey = false) => {
        if (shiftKey && lastClicked) {
            // Range selection
            const rStart = Math.min(lastClicked.row, row);
            const rEnd = Math.max(lastClicked.row, row);
            const cStart = Math.min(lastClicked.col, col);
            const cEnd = Math.max(lastClicked.col, col);

            const range = [];
            for (let r = rStart; r <= rEnd; r++) {
                for (let c = cStart; c <= cEnd; c++) {
                    range.push({ row: r, col: c });
                }
            }
            applyToolToCells(range);
        } else {
            // Single selection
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

    const getSeatColor = (type, status) => {
        if (status === 'GAP') return 'bg-neutral-900/40 hover:bg-neutral-800 text-neutral-700';
        return 'hover:opacity-80'; // Background color handled by style
    };

    const getSeatStyle = (type, status) => {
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
                        onClick={() => setPromptOpen(true)}
                        className="h-10 rounded-xl px-4 text-xs font-black uppercase tracking-widest bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-white gap-2 transition-all active:scale-95"
                    >
                        <Plus size={14} /> Level
                    </Button>
                </div>
            </div>

            <div className="overflow-auto min-h-[550px] flex-1 border border-neutral-800 rounded-3xl p-8 bg-black/40 backdrop-blur-sm shadow-inner relative select-none">
                <div
                    className="grid gap-1.5 mx-auto w-fit"
                    style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
                    onMouseLeave={() => setIsMouseDown(false)}
                >
                    {grid.map((cell) => (
                        <button
                            key={`${cell.row}-${cell.col}`}
                            onMouseDown={(e) => {
                                setIsMouseDown(true);
                                handleCellAction(cell.row, cell.col, e.shiftKey);
                            }}
                            onMouseEnter={() => {
                                if (isMouseDown) {
                                    handleCellAction(cell.row, cell.col);
                                }
                            }}
                            style={getSeatStyle(cell.type, cell.status)}
                            className={cn(
                                "w-6 h-6 rounded-md flex items-center justify-center transition-all group border border-transparent hover:scale-110 active:scale-95 duration-75",
                                "focus:outline-none focus:ring-2 focus:ring-white/20 focus:z-10",
                                getSeatColor(cell.type, cell.status)
                            )}
                        >
                            {cell.status === 'ACTIVE' ? (
                                <Armchair size={12} strokeWidth={3} />
                            ) : (
                                <span className="text-[6px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                                    {cell.row}-{cell.col}
                                </span>
                            )}
                        </button>
                    ))}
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
        </div>
    );
}
