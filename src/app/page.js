import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar, MapPin } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";

// Force dynamic to ensure we see new events
export const dynamic = 'force-dynamic';

export default async function Home() {
  const { data: events } = await supabaseAdmin
    .from('events')
    .select('*, locations(name)')
    .order('date', { ascending: true });

  const { data: locations } = await supabaseAdmin.from('locations').select('*');

  const safeEvents = events || [];

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <header className="mb-12 text-center">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent mb-4">
          TicketMaster 2.0
        </h1>
        <p className="text-gray-400">Select an event to book your seats.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {safeEvents.length === 0 ? (
          <div className="col-span-full text-center py-20 bg-neutral-900 rounded-xl border border-neutral-800">
            <h3 className="text-xl font-bold text-gray-500 mb-2">No Events Scheduled</h3>
            <p className="text-gray-600 mb-6">Check back later for new shows.</p>
            <Link href="/admin/events/new" className="text-blue-500 hover:underline">
              Admin: Create Event
            </Link>
          </div>
        ) : (
          safeEvents.map(event => (
            <Link href={`/event/${event.id}`} key={event.id} className="block group">
              <Card className="bg-neutral-900 border-neutral-800 h-full transition-all group-hover:border-blue-500/50 group-hover:shadow-[0_0_30px_-5px_rgba(59,130,246,0.15)]">
                <CardHeader>
                  <CardTitle className="text-xl text-white group-hover:text-blue-400 transition-colors">
                    {event.name}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    <Calendar size={14} />
                    {new Date(event.date).toLocaleDateString()} at {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <MapPin size={14} />
                    {event.locations?.name || 'Unknown Location'}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      <div className="text-center mt-20">
        <Link href="/admin/orders" className="text-sm text-gray-600 hover:text-gray-400">
          Admin Dashboard
        </Link>
      </div>
    </div>
  );
}
