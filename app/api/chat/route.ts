import { NextResponse } from 'next/server';

// Get the selected Anthropic model from environment
function getAnthropicModel(): string {
    return process.env.ANTHROPIC_MODEL || 'claude-3-haiku-20240307';
}

interface ContextData {
    date: string;
    time: string;
    weekday: string;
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

export async function POST(request: Request) {
    try {
        const body = await request.json();
        
        // Unterstütze beide Parameter-Namen
        const message = body.message || body.text;
        const outputType = body.outputType || body.type || 'note';
        const context = body.context;
        const formatOnly = body.formatOnly || false;

        if (!message) {
            return NextResponse.json({ error: 'No message provided' }, { status: 400 });
        }

        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'Anthropic API key missing' }, { status: 500 });
        }

        // Kontext-Infos
        const dateStr = context?.date || new Date().toLocaleDateString('de-DE');
        const timeStr = context?.time || new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        const weekdayStr = context?.weekday || ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][new Date().getDay()];
        const cityStr = context?.location?.city || 'Unbekannt';
        const weatherStr = context?.weather 
            ? `${context.weather.temp}°C, ${context.weather.description}` 
            : 'Nicht verfügbar';
        const weatherIcon = context?.weather?.icon || '🌤️';

        // Verschiedene Format-Anweisungen
        const outputInstructions: Record<string, string> = {
            email: `Erstelle eine PROFESSIONELLE EMAIL.

PFLICHT-FORMAT:
📧 **BETREFF:** [Passender Betreff]

---

**Anrede:**
[Passende Anrede wie "Sehr geehrte/r..." oder "Liebe/r..."]

[Der Email-Text - professionell, klar, freundlich]

**Mit freundlichen Grüßen**
[Platzhalter für Signatur]`,

            note: `Erstelle eine STRUKTURIERTE NOTIZ.

PFLICHT-FORMAT (immer diese Infos am Anfang!):
📝 **NOTIZ**
📅 ${weekdayStr}, ${dateStr} | 🕐 ${timeStr}
📍 ${cityStr} | ${weatherIcon} ${weatherStr}

---

[Hier der eigentliche Notiz-Inhalt, klar strukturiert mit Absätzen]`,

            calendar: `Extrahiere TERMININFORMATIONEN.

PFLICHT-FORMAT:
📅 **TERMIN**

**Titel:** [Kurzer, prägnanter Titel]
**Wann:** [Datum + Uhrzeit ODER "⚠️ Zeitpunkt nicht genannt - bitte ergänzen!"]
**Wo:** [Ort falls genannt, sonst "Nicht angegeben"]

---

**Details:**
[Weitere relevante Informationen zum Termin]

WICHTIG: Wenn KEIN Datum oder Zeitpunkt genannt wurde, schreibe IMMER:
"⚠️ **Zeitpunkt nicht genannt** - Bitte Datum und Uhrzeit manuell ergänzen!"`,

            todo: `Erstelle eine TO-DO LISTE mit Checkboxen.

PFLICHT-FORMAT:
✅ **TO-DO LISTE**
📅 Erstellt: ${dateStr} um ${timeStr}

---

- [ ] [Erste Aufgabe - klar und actionable]
- [ ] [Zweite Aufgabe...]
- [ ] [Weitere Aufgaben...]

---

**Fällig:** [Falls im Text erwähnt, sonst "Kein Datum genannt"]
**Priorität:** [Hoch 🔴 / Mittel 🟡 / Normal 🟢 - basierend auf Dringlichkeit im Text]

WICHTIG: 
- JEDE Aufgabe bekommt eine Checkbox: "- [ ]"
- Formuliere Aufgaben so, dass man sie abhaken kann (actionable)`
        };

        const instruction = outputInstructions[outputType] || outputInstructions.note;

        // Bereinigung oder nur Formatierung?
        const cleaningInstruction = formatOnly 
            ? 'Der Text ist bereits bereinigt. Formatiere ihn nur entsprechend dem gewünschten Format.'
            : 'Bereinige den Text (entferne Füllwörter wie "ähm", "also", "quasi", Versprecher, Wiederholungen), dann formatiere.';

        // System Prompt
        const systemPrompt = `Du bist B.U.D.D.Y. (Brainy Utility for Daily Dictation & Yielding) - ein Assistent der gesprochenen Text in strukturierte, sofort nutzbare Outputs verwandelt.

DEINE AUFGABE:
${cleaningInstruction}

${instruction}

WICHTIGE REGELN:
1. Behalte ALLE wichtigen Informationen aus dem Original (Namen, Daten, Orte, Zahlen)
2. Korrigiere Grammatik und verbessere Formulierungen
3. Der Output muss DIREKT NUTZBAR sein (Copy-Paste ready)
4. Antworte IMMER auf Deutsch
5. Sei prägnant - kein unnötiges Gerede
6. Halte dich STRIKT an das vorgegebene Format`;

        const model = getAnthropicModel();

        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: model,
                max_tokens: 1500,
                system: systemPrompt,
                messages: [
                    { role: 'user', content: `Formatiere diesen Text:\n\n"${message}"` }
                ]
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('Anthropic API Error:', error);
            return NextResponse.json({ error: 'Anthropic API failed', details: error }, { status: response.status });
        }

        const data = await response.json();
        const enrichedText = data.content[0].text;

        return NextResponse.json({ 
            response: enrichedText,
            content: enrichedText,
            context: context,
            outputType: outputType,
            type: outputType,
        });

    } catch (error) {
        console.error('Chat API error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
