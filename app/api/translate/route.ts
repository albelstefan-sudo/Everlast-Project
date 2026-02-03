import { NextResponse } from 'next/server';
import { getApiKey, getModel } from '@/lib/api-keys';

/**
 * API Route: Text ins Englische übersetzen
 * 
 * Input:
 *   - text: Der zu übersetzende Text
 */
export async function POST(request: Request) {
    try {
        const { text } = await request.json();

        if (!text) {
            return NextResponse.json({ error: 'No text provided' }, { status: 400 });
        }

        // API Key aus Settings oder .env laden
        const apiKey = getApiKey('anthropic');
        if (!apiKey) {
            return NextResponse.json({ 
                error: 'Anthropic API Key fehlt! Bitte in den Einstellungen eingeben.',
                code: 'MISSING_API_KEY' 
            }, { status: 500 });
        }

        const systemPrompt = `Du bist ein professioneller Übersetzer. Deine Aufgabe ist es, deutschen Text ins Englische zu übersetzen.

REGELN:
1. Übersetze natürlich und flüssig - nicht wortwörtlich
2. Behalte den Stil und Ton des Originals bei
3. Behalte Formatierung bei (Markdown, Aufzählungen etc.)
4. Namen, Firmennamen und technische Begriffe können beibehalten werden
5. Bei formellen Texten (Emails, Geschäftliches) → Formelles Englisch
6. Bei informellen Texten (Notizen, Todos) → Natürliches Englisch

AUSGABE:
- NUR die englische Übersetzung
- KEINE Erklärungen oder Kommentare
- KEIN "Here is the translation..."`;

        console.log(`🌐 Translate API: Übersetze ${text.length} Zeichen ins Englische`);

        const model = getModel('anthropic');

        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: model,
                max_tokens: 2000,
                temperature: 0.3, // Niedrig für konsistente Übersetzungen
                system: systemPrompt,
                messages: [
                    { role: 'user', content: `Übersetze folgenden Text ins Englische:\n\n${text}` }
                ]
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('Anthropic API Error:', error);
            return NextResponse.json({ error: 'Anthropic API failed', details: error }, { status: response.status });
        }

        const data = await response.json();
        const translatedText = data.content[0].text;

        console.log(`✅ Übersetzung fertig: ${text.length} → ${translatedText.length} Zeichen`);

        return NextResponse.json({ 
            original: text,
            translated: translatedText,
        });

    } catch (error) {
        console.error('Translate API error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
