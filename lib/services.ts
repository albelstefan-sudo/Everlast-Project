import { AudioRecorder } from './audioRecorder';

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

class ServiceManager {
    private recorder: AudioRecorder;

    constructor() {
        this.recorder = new AudioRecorder();
    }

    async startRecording() {
        console.log("🎤 Services: Starting recording...");
        await this.recorder.start();
        return true;
    }

    async stopRecording(): Promise<string> {
        console.log("🛑 Services: Stopping recording and processing...");

        // 1. Get Audio Blob
        const audioBlob = await this.recorder.stop();

        // 2. Send to Whisper API
        console.log("📤 Services: Sending to Whisper...", audioBlob.size, "bytes");
        const formData = new FormData();
        formData.append('file', audioBlob);

        try {
            const response = await fetch('/api/transcribe', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Transcription failed');
            }

            const data = await response.json();
            console.log("📝 Services: Transcribed:", data.text);
            return data.text;
        } catch (error) {
            console.error("Transcription Error:", error);
            throw error;
        }
    }

    /**
     * NUR Text bereinigen (Füllwörter entfernen)
     * Mit Rubrik-spezifischer Tonalität!
     */
    async cleanText(text: string, categoryId?: string): Promise<string> {
        console.log("🧹 Services: Cleaning text...", categoryId ? `(Rubrik: ${categoryId})` : '');
        
        try {
            const response = await fetch('/api/clean', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, categoryId }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Text cleaning failed');
            }

            const data = await response.json();
            console.log("✨ Services: Cleaned:", data.cleaned);
            return data.cleaned;
        } catch (error) {
            console.error("Text Cleaning Error:", error);
            throw error;
        }
    }

    /**
     * Text formatieren (als Email, Notiz, etc.)
     * Erwartet bereits bereinigten Text!
     */
    async formatText(cleanedText: string, outputType: string, context: ContextData | null): Promise<string> {
        console.log("📝 Services: Formatting as", outputType);
        
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    message: cleanedText,
                    outputType: outputType,
                    context: context,
                    formatOnly: true, // Text ist bereits bereinigt
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Formatting failed');
            }

            const data = await response.json();
            console.log("📄 Services: Formatted");
            return data.response;
        } catch (error) {
            console.error("Formatting Error:", error);
            throw error;
        }
    }

    /**
     * Kompletter Flow: Bereinigen UND Formatieren in einem Schritt
     * (für wenn Typ vorher gewählt wurde)
     */
    async enrichWithAI(text: string, outputType: string, context: ContextData | null): Promise<any> {
        console.log("🧠 Services: Sending to Claude...");
        console.log("   Text:", text);
        console.log("   Output Type:", outputType);
        console.log("   Context:", context);
        
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    message: text,
                    outputType: outputType,
                    context: context,
                    formatOnly: false, // Bereinigen UND Formatieren
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'AI Enrichment failed');
            }

            const data = await response.json();
            console.log("🤖 Services: AI Response received");

            return {
                category: outputType,
                content: data.response
            };
        } catch (error) {
            console.error("AI Enrichment Error:", error);
            throw error;
        }
    }

    /**
     * Speichern in Datenbank
     * 
     * WICHTIG: category_name wird gespeichert, damit die Info erhalten bleibt,
     * auch wenn die Rubrik später gelöscht/archiviert wird!
     */
    async saveEntry(data: {
        original_text: string;
        cleaned_text: string;
        formatted_text: string;
        category_id: string;
        category_name: string;  // NEU: "💪 Fitness" etc.
        type: string;
    }) {
        console.log(`💾 Services: Saving to database in "${data.category_name}"...`);
        
        try {
            const response = await fetch('/api/entries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Save failed');
            }

            const result = await response.json();
            console.log(`✅ Services: Saved entry ${result.entry.id} in "${data.category_name}"`);
            return result.entry;
        } catch (error) {
            console.error("Save Error:", error);
            throw error;
        }
    }
}

export const services = new ServiceManager();
