import { NextResponse } from 'next/server';
import { getApiKey } from '@/lib/api-keys';

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as Blob;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // API Key aus Settings oder .env laden
        const apiKey = getApiKey('openai');
        if (!apiKey) {
            return NextResponse.json({ 
                error: 'OpenAI API Key fehlt! Bitte in den Einstellungen eingeben.',
                code: 'MISSING_API_KEY' 
            }, { status: 500 });
        }

        const openAIFormData = new FormData();
        openAIFormData.append('file', file, 'audio.webm');
        openAIFormData.append('model', 'whisper-1');

        const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
            },
            body: openAIFormData,
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('Whisper API Error:', error);
            return NextResponse.json({ error: 'Whisper API failed', details: error }, { status: response.status });
        }

        const data = await response.json();
        return NextResponse.json({ text: data.text });

    } catch (error) {
        console.error('Transcription error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
