"use client"

import * as React from 'react';
import { useState, useMemo } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Select, type SelectOption } from "@/components/ui/select";

export interface Column<T> {
    header: string
    key: keyof T | string
    className?: string
    render?: (item: T) => React.ReactNode
}

export interface FilterOption {
    key: string
    label: string
    options: SelectOption[]
}

export interface AdminDataTableProps<T> {
    columns: Column<T>[]
    data: T[]
    searchKey: keyof T
    filterOptions?: FilterOption[]
    pageSize?: number
    rowClassName?: (item: T) => string
}

export default function AdminDataTable<T extends { id?: string | number }>({
    columns,
    data,
    searchKey,
    filterOptions = [],
    pageSize = 10,
    rowClassName,
}: AdminDataTableProps<T>) {
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState<Record<string, string>>({});

    // Filter and Search Logic
    const filteredData = useMemo(() => {
        return data.filter((item) => {
            // Search
            const searchValue = item[searchKey];
            const searchMatch = !searchQuery ||
                String(searchValue)?.toLowerCase().includes(searchQuery.toLowerCase());

            // Filters
            const filterMatch = Object.entries(filters).every(([key, value]) => {
                if (!value || value === "ALL") return true;
                return (item as any)[key] === value;
            });

            return searchMatch && filterMatch;
        });
    }, [data, searchQuery, filters, searchKey]);

    // Pagination Logic
    const totalPages = Math.ceil(filteredData.length / pageSize);
    const paginatedData = filteredData.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800">
                <div className="relative w-full md:w-96 pl-10 pr-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl group focus-within:border-emerald-500/50 transition-all">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-emerald-400 transition-colors" size={18} />
                    <input
                        placeholder={`Search by ${String(searchKey)}...`}
                        className="bg-transparent border-none text-sm outline-none w-full text-gray-300 placeholder:text-gray-600"
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                        }}
                    />
                </div>

                <div className="flex gap-3 w-full md:w-auto">
                    {filterOptions.map((opt) => (
                        <Select
                            key={opt.key}
                            placeholder={`All ${opt.label}s`}
                            value={filters[opt.key] || "ALL"}
                            onValueChange={(val) => {
                                setFilters(prev => ({ ...prev, [opt.key]: val }));
                                setCurrentPage(1);
                            }}
                            options={[
                                { label: `All ${opt.label}s`, value: "ALL" },
                                ...opt.options
                            ]}
                            className="w-44"
                        />
                    ))}
                </div>
            </div>

            <div className="border rounded-lg border-neutral-800 bg-neutral-900 overflow-hidden overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow className="border-neutral-800 hover:bg-transparent">
                            {columns.map((col) => (
                                <TableHead key={col.header} className={col.className}>
                                    {col.header}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedData.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="text-center h-24 text-gray-500">
                                    No records found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginatedData.map((item, idx) => (
                                <TableRow key={item.id || idx} data-row-id={item.id} className={cn("border-neutral-800 hover:bg-neutral-800/50", rowClassName?.(item))}>
                                    {columns.map((col) => (
                                        <TableCell key={col.header} className={cn("text-gray-300", col.className)}>
                                            {col.render ? col.render(item) : (item as any)[col.key]}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-between text-sm text-gray-400">
                    <span>
                        Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filteredData.length)} of {filteredData.length} entries
                    </span>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(p => p - 1)}
                        >
                            <ChevronLeft size={16} />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(p => p + 1)}
                        >
                            <ChevronRight size={16} />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
