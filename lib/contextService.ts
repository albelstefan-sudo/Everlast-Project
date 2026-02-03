// Context Service - holt Datum, Uhrzeit, Ort und Wetter

export interface ContextData {
    date: string;           // z.B. "01.02.2025"
    time: string;           // z.B. "14:32"
    weekday: string;        // z.B. "Samstag"
    location: {
        city: string;
        country: string;
    };
    weather: {
        temp: number;
        description: string;
        icon: string;
    };
}

// Datum und Uhrzeit formatieren
function getDateTime(): { date: string; time: string; weekday: string } {
    const now = new Date();
    
    const weekdays = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    
    return {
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
}

// Standort via IP ermitteln
async function getLocation(): Promise<{ city: string; country: string }> {
    try {
        const response = await fetch('http://ip-api.com/json/?lang=de');
        const data = await response.json();
        
        if (data.status === 'success') {
            return {
                city: data.city || 'Unbekannt',
                country: data.country || 'Unbekannt'
            };
        }
    } catch (error) {
        console.error('Location fetch error:', error);
    }
    
    return { city: 'Unbekannt', country: 'Unbekannt' };
}

// Wetter abrufen (via wttr.in - kostenlos, kein API Key nötig)
async function getWeather(city: string): Promise<{ temp: number; description: string; icon: string }> {
    try {
        const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
        const data = await response.json();
        
        const current = data.current_condition?.[0];
        
        if (current) {
            const temp = parseInt(current.temp_C);
            const description = current.lang_de?.[0]?.value || current.weatherDesc?.[0]?.value || 'Unbekannt';
            
            // Wetter-Icon basierend auf Code
            const code = parseInt(current.weatherCode);
            let icon = '🌤️';
            
            if (code === 113) icon = '☀️';           // Sonnig
            else if (code === 116) icon = '⛅';       // Teilweise bewölkt
            else if (code === 119 || code === 122) icon = '☁️';  // Bewölkt
            else if (code >= 176 && code <= 299) icon = '🌧️';    // Regen
            else if (code >= 300 && code <= 399) icon = '❄️';    // Schnee
            else if (code >= 200 && code <= 232) icon = '⛈️';    // Gewitter
            
            return { temp, description, icon };
        }
    } catch (error) {
        console.error('Weather fetch error:', error);
    }
    
    return { temp: 0, description: 'Nicht verfügbar', icon: '🌡️' };
}

// Alles zusammen abrufen
export async function getFullContext(): Promise<ContextData> {
    const dateTime = getDateTime();
    const location = await getLocation();
    const weather = await getWeather(location.city);
    
    return {
        ...dateTime,
        location,
        weather
    };
}

// Kontext als formatierten String für den Prompt
export function formatContextForPrompt(context: ContextData): string {
    return `AKTUELLER KONTEXT:
- Datum: ${context.weekday}, ${context.date}
- Uhrzeit: ${context.time}
- Ort: ${context.location.city}, ${context.location.country}
- Wetter: ${context.weather.icon} ${context.weather.temp}°C, ${context.weather.description}`;
}

// Kontext als HTML für die Anzeige
export function formatContextAsHTML(context: ContextData): string {
    return `
<div class="context-header">
    <span class="context-item">📅 ${context.weekday}, ${context.date}</span>
    <span class="context-item">🕐 ${context.time}</span>
    <span class="context-item">📍 ${context.location.city}</span>
    <span class="context-item">${context.weather.icon} ${context.weather.temp}°C</span>
</div>`;
}
