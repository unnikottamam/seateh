import { Ticket } from 'lucide-react';

interface EventsEmptyStateProps {
    title?: string;
    description?: string;
}

export default function EventsEmptyState({
    title = 'No Events Scheduled',
    description = 'Check back soon — new shows are added regularly.',
}: EventsEmptyStateProps) {
    return (
        <section className="py-24 text-center">
            <div className="inline-flex flex-col items-center gap-4 p-12 rounded-3xl bg-neutral-900/30 border border-neutral-800">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                    <Ticket size={28} className="text-emerald-500" />
                </div>
                <h2 className="text-2xl font-black text-white">{title}</h2>
                <p className="text-gray-500 text-sm max-w-xs">{description}</p>
            </div>
        </section>
    );
}
