import EventsLandingClient from './events/EventsLandingClient';
import { type Metadata } from 'next';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seateh.com';

export const metadata: Metadata = {
    title: 'SeatEh — Event Ticketing & Seat Selection for Anyone Hosting Events in Canada',
    description: 'SeatEh makes it easy to sell event tickets online — interactive seat selection, real-time availability, and secure flexible checkout. Perfect for concerts, theatre, sports, festivals, community events, and more. No hidden fees.',
    keywords: [
        'event ticketing Canada',
        'online ticket sales',
        'sell tickets online Canada',
        'seat selection ticketing',
        'event management platform',
        'concert ticketing',
        'theatre ticketing platform',
        'sports event tickets',
        'festival ticketing',
        'event organizer software',
        'Canadian ticketing platform',
        'venue seat map',
        'general admission tickets',
        'ticket booking system',
        'online event registration Canada',
    ],
    alternates: { canonical: APP_URL },
    openGraph: {
        title: 'SeatEh — Event Ticketing for Anyone Hosting Events in Canada',
        description: 'Sell tickets online with interactive seat maps, real-time availability, and secure flexible checkout. No hidden fees. Built for concerts, theatre, sports, festivals, community events, and more.',
        type: 'website',
        siteName: 'SeatEh',
        locale: 'en_CA',
        url: APP_URL,
    },
    twitter: {
        card: 'summary_large_image',
        title: 'SeatEh — Event Ticketing & Seat Selection Platform',
        description: 'Sell tickets online with interactive seat maps and secure flexible checkout. No hidden fees. Built for concerts, community events, sports, theatre, and more.',
    },
    robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true },
    },
};

const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'SeatEh',
    url: APP_URL,
    description: 'SeatEh is a Canadian event ticketing platform with interactive seat selection and general-admission ticket sales for anyone hosting live events.',
};

const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'SeatEh',
    url: APP_URL,
    description: 'Online event ticketing and seat selection for anyone hosting live events across Canada.',
    potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${APP_URL}/events?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
    },
};

const softwareJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'SeatEh',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: 'Event ticketing platform with interactive seat selection and general-admission ticket sales for Canadian organizations.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'CAD' },
};

export default function Home() {
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }} />
            <EventsLandingClient />
        </>
    );
}
