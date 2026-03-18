"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select } from "@/components/ui/select"
import DateTimePicker from "@/components/ui/date-time-picker"
import React from 'react';

interface Location {
    id: string;
    name: string;
    rows: number;
    cols: number;
}

export default function CreateEventPage() {
    const router = useRouter();
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState("");
    const [date, setDate] = useState("");
    const [locationId, setLocationId] = useState("");

    useEffect(() => {
        fetch('/api/locations')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setLocations(data);
                    if (data.length > 0) setLocationId(data[0].id);
                } else {
                    console.error("Expected array but got:", data);
                    setLocations([]);
                }
            })
            .catch(err => {
                console.error("Failed to fetch locations:", err);
                setLocations([]);
            });
    }, []);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);

        const data = {
            name,
            date,
            locationId
        };

        try {
            const res = await fetch('/api/events', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (res.ok) {
                router.push('/admin/events'); // Redirect to events list
                router.refresh();
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-2xl mx-auto py-8">
            <Card className="bg-neutral-950 border-neutral-800 text-white shadow-2xl overflow-hidden rounded-3xl">
                <div className="h-1 bg-gradient-to-r from-blue-500 to-purple-500 opacity-50"></div>
                <CardHeader className="p-8">
                    <CardTitle className="text-3xl font-black italic tracking-tighter">CREATE NEW EVENT</CardTitle>
                    <CardDescription className="text-gray-500">Schedule a new show at a location.</CardDescription>
                </CardHeader>
                <CardContent className="p-8 pt-0">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="space-y-3">
                            <Label htmlFor="name" className="text-xs font-black uppercase tracking-widest text-gray-400">Event Name</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Summer Concert"
                                required
                                className="h-12 bg-neutral-900 border-neutral-800 rounded-xl focus:ring-blue-500/20"
                            />
                        </div>

                        <div className="space-y-3">
                            <DateTimePicker
                                label="Date & Time"
                                value={date}
                                onChange={setDate}
                            />
                        </div>

                        <div className="space-y-3">
                            <Label htmlFor="locationId" className="text-xs font-black uppercase tracking-widest text-gray-400">Location / Venue</Label>
                            <Select
                                value={locationId}
                                onValueChange={setLocationId}
                                placeholder="Select a location..."
                                options={locations.map(loc => ({
                                    label: `${loc.name} (${loc.rows * loc.cols} seats)`,
                                    value: loc.id
                                }))}
                                className="h-12 bg-neutral-900"
                            />
                        </div>

                        <Button type="submit" className="w-full h-14 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-lg transition-all shadow-xl shadow-blue-600/20" disabled={loading}>
                            {loading ? 'Creating...' : 'INITIALIZE EVENT'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
