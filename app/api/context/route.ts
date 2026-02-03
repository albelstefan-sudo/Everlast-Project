import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const now = new Date();
        const weekdays = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
        
        const dateTime = {
            date: now.toLocaleDateString('de-DE', { 
                day: '2-digit', 
                month: '2-digit', 
                year: 'numeric' 
            }),
            time: now.toLocaleTimeString('de-DE', { 
                hour: '2-digit', 
                minute: '2-digit' 
            }),
            weekday: weekdays[now.getDay()]
        };
        
        // Standort via IP
        let location = { city: 'Wien', country: 'Österreich' }; // Fallback
        try {
            const locResponse = await fetch('http://ip-api.com/json/?lang=de', {
                cache: 'no-store'
            });
            const locData = await locResponse.json();
            if (locData.status === 'success') {
                location = {
                    city: locData.city || 'Unbekannt',
                    country: locData.country || 'Unbekannt'
                };
            }
        } catch (e) {
            console.error('Location error:', e);
        }
        
        // Wetter
        let weather = { temp: 10, description: 'Nicht verfügbar', icon: '🌤️' };
        try {
            const weatherResponse = await fetch(
                `https://wttr.in/${encodeURIComponent(location.city)}?format=j1`,
                { cache: 'no-store' }
            );
            const weatherData = await weatherResponse.json();
            const current = weatherData.current_condition?.[0];
            
            if (current) {
                const code = parseInt(current.weatherCode);
                let icon = '🌤️';
                if (code === 113) icon = '☀️';
                else if (code === 116) icon = '⛅';
                else if (code === 119 || code === 122) icon = '☁️';
                else if (code >= 176 && code <= 299) icon = '🌧️';
                else if (code >= 300 && code <= 399) icon = '❄️';
                else if (code >= 200 && code <= 232) icon = '⛈️';
                
                weather = {
                    temp: parseInt(current.temp_C),
                    description: current.lang_de?.[0]?.value || current.weatherDesc?.[0]?.value || 'Unbekannt',
                    icon
                };
            }
        } catch (e) {
            console.error('Weather error:', e);
        }
        
        return NextResponse.json({
            ...dateTime,
            location,
            weather
        });
        
    } catch (error) {
        console.error('Context error:', error);
        return NextResponse.json({ error: 'Failed to get context' }, { status: 500 });
    }
}
