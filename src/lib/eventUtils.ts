export function formatDate(
    date: Date | string,
    timezone = 'America/Vancouver',
    format: 'long' | 'short' = 'long',
) {
    try {
        const options: Intl.DateTimeFormatOptions =
            format === 'long'
                ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: timezone }
                : { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: timezone };
        return new Intl.DateTimeFormat('en-US', options).format(new Date(date));
    } catch {
        return new Date(date).toLocaleDateString();
    }
}

export function formatTime(date: Date | string, timezone = 'America/Vancouver') {
    try {
        return new Intl.DateTimeFormat('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: timezone,
        }).format(new Date(date));
    } catch {
        return new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
}

export function getDateParts(date: Date | string, timezone = 'America/Vancouver') {
    const d = new Date(date);
    return {
        day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: timezone }).format(d),
        month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: timezone }).format(d),
        year: new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: timezone }).format(d),
    };
}

export function getDaysUntil(date: Date | string) {
    const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    if (days < 0) return null;
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `${days} days away`;
}
