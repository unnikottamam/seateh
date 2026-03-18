import EventsLandingClient from './events/EventsLandingClient';
import { type Metadata } from 'next';

export const metadata: Metadata = {
    title: 'SeatEh — Smarter Ticketing for Live Events',
    description: 'SeatEh is a modern seat-based ticketing platform. Create events, design seating maps, sell tickets, and manage reservations — all in one place.',
    keywords: ['ticketing platform', 'event management', 'seat booking', 'online ticketing', 'live events'],
    openGraph: {
        title: 'SeatEh — Smarter Ticketing for Live Events',
        description: 'Create, manage, and sell tickets for any live event with SeatEh.',
        type: 'website',
    },
};

export default function Home() {
    return <EventsLandingClient />;
}
