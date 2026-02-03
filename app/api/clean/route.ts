import { NextResponse } from 'next/server';
import { getCategoryById } from '@/lib/db/categories';
import { TONALITY_DESCRIPTIONS, TonalityPreset } from '@/lib/db/types';
import { getApiKey, getModel } from '@/lib/api-keys';

/**
 * API Route: Text bereinigen mit Rubrik-spezifischer Tonalität
 * 
 * Input:
 *   - text: Der zu bereinigende Text
 *   - categoryId: (optional) ID der Rubrik für Tonalität
 */
export async function POST(request: Request) {
    try {
        const { text, categoryId } = await request.json();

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

        // Rubrik laden für Tonalität
        let tonality: TonalityPreset = 'casual';
        let tonalityCustom = '';
        let temperature = 0.5;
        let categoryName = '';
        
        if (categoryId) {
            try {
                const category = await getCategoryById(categoryId);
                if (category) {
                    tonality = category.tonality || 'casual';
                    tonalityCustom = category.tonality_custom || '';
                    temperature = category.temperature ?? 0.5;
                    categoryName = `${category.icon} ${category.name}`;
                    console.log(`🎨 Verwende Tonalität von "${categoryName}": ${tonality} (temp: ${temperature})`);
                }
            } catch (error) {
                console.error('Fehler beim Laden der Rubrik:', error);
            }
        }

        // Tonalitäts-spezifischen Prompt erstellen
        const tonalityPrompt = tonality === 'custom' && tonalityCustom
            ? tonalityCustom
            : TONALITY_DESCRIPTIONS[tonality]?.prompt || TONALITY_DESCRIPTIONS.casual.prompt;

        const systemPrompt = `Du bist ein intelligenter Textverarbeiter. Deine Aufgabe ist es, gesprochenen Text zu bereinigen und dabei eine bestimmte Tonalität zu verwenden.

TONALITÄT FÜR DIESE RUBRIK${categoryName ? ` (${categoryName})` : ''}:
${tonalityPrompt}

GRUNDLEGENDE AUFGABEN (IMMER):
1. ENTFERNE Füllwörter: "ähm", "äh", "also", "halt", "sozusagen", "quasi", "irgendwie", "na ja", "weißt du"
2. ENTFERNE Versprecher und Selbstkorrekturen: "also nein", "ich meine", "warte mal"
3. ENTFERNE Wiederholungen: "das das", doppelte Wörter
4. KORRIGIERE offensichtliche Grammatikfehler

BEHALTE ZWINGEND:
- ALLE inhaltlichen Informationen (Namen, Daten, Zeiten, Orte, Zahlen, Fakten)
- Den ursprünglichen Sinn
- Die Sprache (Deutsch bleibt Deutsch)

AUSGABE:
- NUR der bereinigte/formatierte Text
- KEINE Erklärungen, KEIN "Hier ist..."
- KEIN Markdown (außer bei bullet_points Tonalität)
- Ein natürlich klingender Text`;

        console.log(`🤖 Clean API: Verarbeite ${text.length} Zeichen mit Tonalität "${tonality}" (temp: ${temperature})`);

        const model = getModel('anthropic');
        console.log(`🤖 Verwende Modell: ${model}`);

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
                temperature: temperature, // Rubrik-spezifische Temperatur!
                system: systemPrompt,
                messages: [
                    { role: 'user', content: `Bereinige und formatiere diesen Text:\n\n"${text}"` }
                ]
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('Anthropic API Error:', error);
            return NextResponse.json({ error: 'Anthropic API failed', details: error }, { status: response.status });
        }

        const data = await response.json();
        const cleanedText = data.content[0].text;

        console.log(`✅ Text bereinigt: ${text.length} → ${cleanedText.length} Zeichen`);

        return NextResponse.json({ 
            original: text,
            cleaned: cleanedText,
            tonality: tonality,
            temperature: temperature,
            categoryName: categoryName || null,
        });

    } catch (error) {
        console.error('Clean API error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
