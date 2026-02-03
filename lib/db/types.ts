// =============================================================================
// B.U.D.D.Y. - Datenbank Typen
// =============================================================================

// ═══════════════════════════════════════════════════════════════════════════
// TERMINOLOGIE:
// - RUBRIK = Benutzerdefiniert (Beruflich, Privat, Fitness, Tagebuch...)
// - KATEGORIE = Vordefiniert (Email, Notiz, Termin, To-Do)
// ═══════════════════════════════════════════════════════════════════════════

// Tonalität für Claude-Verarbeitung
export type TonalityPreset = 
  | 'professional'  // Formell, geschäftlich
  | 'casual'        // Locker, freundlich
  | 'minimal'       // Nur Füllwörter entfernen, sonst original
  | 'creative'      // Kreativ, ausgeschmückt
  | 'bullet_points' // Stichpunkte
  | 'custom';       // Eigene Beschreibung

// Rubrik (Beruflich, Privat, Fitness, etc.)
export interface Category {
  id: string;
  name: string;
  icon: string;  // Emoji
  color: string; // Hex color für UI
  created_at: string;
  sort_order: number;
  archived: boolean;  // Versteckt aber nicht gelöscht
  
  // NEU: Tonalität für Claude
  tonality: TonalityPreset;
  tonality_custom: string;  // Eigene Beschreibung wenn tonality='custom'
  temperature: number;       // 0.0 - 1.0 (wie kreativ)
  
  [key: string]: unknown;  // Index signature für LanceDB
}

// Eintrag (transkribierte Spracheingabe)
export interface Entry {
  id: string;
  original_text: string;    // Rohtranskription mit "ähm", etc.
  cleaned_text: string;     // Bereinigter Text
  formatted_text: string;   // Formatiert als Email/Notiz/etc.
  
  // Rubrik (benutzerdefiniert)
  category_id: string;      // Rubrik-ID (Referenz)
  category_name: string;    // "💪 Fitness" - bleibt auch wenn Rubrik gelöscht wird!
  
  // Kategorie (vordefiniert)
  type: EntryType;          // email/note/calendar/todo
  
  created_at: string;
  updated_at: string;
}

// Eintrag mit Embedding (für LanceDB)
export interface EntryWithEmbedding extends Entry {
  embedding: number[];  // 1536 Dimensionen (OpenAI text-embedding-3-small)
  [key: string]: unknown;  // Index signature für LanceDB
}

// Kategorie des Eintrags (vordefinierte Formate)
export type EntryType = 'email' | 'note' | 'calendar' | 'todo';

// Tonalitäts-Beschreibungen für UI und Claude
export const TONALITY_DESCRIPTIONS: Record<TonalityPreset, { label: string; description: string; prompt: string }> = {
  professional: {
    label: 'Professionell',
    description: 'Formell und geschäftlich',
    prompt: 'Formuliere den Text professionell und geschäftlich. Verwende eine formelle Sprache, die für Geschäftskorrespondenz geeignet ist.'
  },
  casual: {
    label: 'Locker',
    description: 'Freundlich und entspannt',
    prompt: 'Formuliere den Text locker und freundlich. Verwende eine entspannte, aber dennoch klare Sprache.'
  },
  minimal: {
    label: 'Minimal',
    description: 'Nur Füllwörter entfernen, Original beibehalten',
    prompt: 'Behalte den Text so nah wie möglich am Original. Entferne nur Füllwörter wie "ähm", "also", "halt", Wiederholungen und Versprecher. Die persönliche Stimme und Ausdrucksweise soll erhalten bleiben.'
  },
  creative: {
    label: 'Kreativ',
    description: 'Ausgeschmückt und lebendig',
    prompt: 'Formuliere den Text kreativ und lebendig. Du darfst den Text ausschmücken und interessanter gestalten, solange die Kernaussage erhalten bleibt.'
  },
  bullet_points: {
    label: 'Stichpunkte',
    description: 'Strukturiert als Liste',
    prompt: 'Strukturiere den Text als übersichtliche Stichpunkte. Extrahiere die wichtigsten Punkte und liste sie klar auf.'
  },
  custom: {
    label: 'Eigene',
    description: 'Eigene Beschreibung',
    prompt: '' // Wird durch tonality_custom ersetzt
  }
};

// Standard-Rubriken mit Tonalität
export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'created_at'>[] = [
  { 
    name: 'Allgemein', 
    icon: '📋', 
    color: '#6B7280', 
    sort_order: 0, 
    archived: false,
    tonality: 'casual',
    tonality_custom: '',
    temperature: 0.5
  },
  { 
    name: 'Beruflich', 
    icon: '💼', 
    color: '#3B82F6', 
    sort_order: 1, 
    archived: false,
    tonality: 'professional',
    tonality_custom: '',
    temperature: 0.3
  },
  { 
    name: 'Privat', 
    icon: '🏠', 
    color: '#10B981', 
    sort_order: 2, 
    archived: false,
    tonality: 'casual',
    tonality_custom: '',
    temperature: 0.5
  },
  { 
    name: 'Tagebuch', 
    icon: '📔', 
    color: '#EC4899', 
    sort_order: 3, 
    archived: false,
    tonality: 'minimal',
    tonality_custom: '',
    temperature: 0.2
  },
  { 
    name: 'Lernen', 
    icon: '📚', 
    color: '#8B5CF6', 
    sort_order: 4, 
    archived: false,
    tonality: 'bullet_points',
    tonality_custom: '',
    temperature: 0.4
  },
];

// Suchergebnis
export interface SearchResult {
  entry: Entry;
  score: number;  // Ähnlichkeit (0-1)
  category?: Category;
}
