'use client';

import { useEffect } from 'react';
import { useStore } from '@/lib/store';

export default function ContextBar() {
    const { context, fetchContext } = useStore();

    useEffect(() => {
        fetchContext();
        
        // Alle 5 Minuten aktualisieren
        const interval = setInterval(fetchContext, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [fetchContext]);

    if (!context) {
        return (
            <div className="flex items-center justify-center gap-4 py-2 px-4 text-sm text-gray-500">
                <span className="animate-pulse">Lade Kontext...</span>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center gap-6 py-2 px-4 text-sm">
            <div className="flex items-center gap-1.5 text-cyan-400/80">
                <span>📅</span>
                <span>{context.weekday}, {context.date}</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-cyan-400/80">
                <span>🕐</span>
                <span>{context.time}</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-cyan-400/80">
                <span>📍</span>
                <span>{context.location.city}</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-cyan-400/80">
                <span>{context.weather.icon}</span>
                <span>{context.weather.temp}°C, {context.weather.description}</span>
            </div>
        </div>
    );
}
