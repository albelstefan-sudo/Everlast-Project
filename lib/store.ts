import { create } from 'zustand';
import { Category, Entry, EntryType, TonalityPreset } from './db/types';
import { services } from './services';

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

// Buddy Personality Styles
export type BuddyStyle = 'neutral' | 'soft' | 'sharp';

// Buddy Emotions
export type BuddyEmotion = 'idle' | 'listening' | 'processing' | 'thinking' | 'happy' | 'confused' | 'sleepy';

type AppState = {
    // UI State
    isListening: boolean;
    isProcessing: boolean;
    isSaving: boolean;
    isFormatting: boolean;
    
    // Hotkey Trigger (increments when hotkey pressed)
    hotkeyTrigger: number;
    
    // Buddy State
    buddyStyle: BuddyStyle;
    buddyEmotion: BuddyEmotion;
    lastActivityTime: number;
    
    // Output Typ (Kategorie)
    activeTab: EntryType | null;  // NULL = kein Typ ausgewählt
    preSelectedType: boolean;
    needsFormatting: boolean;
    
    // Text State (Zwei-Stufen-Prozess)
    originalText: string;
    cleanedText: string;
    formattedText: string;
    
    // Legacy (für Kompatibilität)
    transcribedText: string;
    aiResponse: string;
    
    // Rubriken (selbst definierte Bereiche)
    categories: Category[];
    selectedCategoryId: string | null;
    
    // Gespeicherter Eintrag
    currentEntry: Entry | null;
    
    // Context
    context: ContextData | null;

    // Actions - UI
    setListening: (status: boolean) => void;
    setProcessing: (status: boolean) => void;
    setSaving: (status: boolean) => void;
    setFormatting: (status: boolean) => void;
    triggerHotkey: () => void;
    
    // Actions - Buddy
    setBuddyStyle: (style: BuddyStyle) => void;
    setBuddyEmotion: (emotion: BuddyEmotion) => void;
    updateActivity: () => void;
    
    // Actions - Output Typ (Kategorie)
    setActiveTab: (tab: EntryType | null) => void;
    selectTypeAndFormat: (tab: EntryType) => Promise<void>;
    setPreSelectedType: (selected: boolean) => void;
    
    // Actions - Text
    setOriginalText: (text: string) => void;
    setCleanedText: (text: string) => void;
    setFormattedText: (text: string) => void;
    setTranscribedText: (text: string) => void;
    setAiResponse: (text: string) => void;
    clearTexts: () => void;
    
    // Actions - Rubriken
    setCategories: (categories: Category[]) => void;
    setSelectedCategoryId: (id: string | null) => void;
    fetchCategories: () => Promise<void>;
    addCategory: (data: { 
        name: string; 
        icon: string; 
        color: string;
        tonality?: TonalityPreset;
        tonality_custom?: string;
        temperature?: number;
    }) => Promise<Category | null>;
    deleteCategory: (id: string) => Promise<boolean>;
    getSelectedCategory: () => Category | null;
    
    // Actions - Entry
    setCurrentEntry: (entry: Entry | null) => void;
    
    // Actions - Context
    setContext: (context: ContextData | null) => void;
    fetchContext: () => Promise<void>;
    
    // Actions - Speichern
    saveEntry: () => Promise<Entry | null>;
};

export const useStore = create<AppState>((set, get) => ({
    // Initial State
    isListening: false,
    isProcessing: false,
    isSaving: false,
    isFormatting: false,
    hotkeyTrigger: 0,
    
    // Buddy Initial State
    buddyStyle: 'neutral',
    buddyEmotion: 'idle',
    lastActivityTime: Date.now(),
    
    activeTab: null,  // Default: KEIN Typ ausgewählt
    preSelectedType: false,
    needsFormatting: false,
    
    originalText: '',
    cleanedText: '',
    formattedText: '',
    transcribedText: '',
    aiResponse: '',
    
    categories: [],
    selectedCategoryId: null,
    
    currentEntry: null,
    context: null,

    // UI Actions
    setListening: (status) => {
        set({ isListening: status, lastActivityTime: Date.now() });
        // Emotion automatisch setzen
        if (status) {
            set({ buddyEmotion: 'listening' });
        }
    },
    
    setProcessing: (status) => {
        set({ isProcessing: status, lastActivityTime: Date.now() });
        // Emotion automatisch setzen
        if (status) {
            set({ buddyEmotion: 'processing' });
        } else if (!get().isListening && !get().isFormatting) {
            set({ buddyEmotion: 'idle' });
        }
    },
    
    setSaving: (status) => {
        set({ isSaving: status, lastActivityTime: Date.now() });
    },
    
    setFormatting: (status) => {
        set({ isFormatting: status, lastActivityTime: Date.now() });
        // Emotion automatisch setzen
        if (status) {
            set({ buddyEmotion: 'thinking' });
        }
    },
    
    // Hotkey trigger - increments to signal VoiceControls
    triggerHotkey: () => {
        console.log('🔥 Store: triggerHotkey called!');
        set((state) => ({ hotkeyTrigger: state.hotkeyTrigger + 1 }));
    },
    
    // Buddy Actions
    setBuddyStyle: (style) => set({ buddyStyle: style }),
    setBuddyEmotion: (emotion) => set({ buddyEmotion: emotion, lastActivityTime: Date.now() }),
    updateActivity: () => set({ lastActivityTime: Date.now() }),
    
    // Tab wechseln (nur UI, ohne Formatierung)
    setActiveTab: (tab) => {
        set({ activeTab: tab, preSelectedType: tab !== null, lastActivityTime: Date.now() });
    },
    
    // Typ wählen UND direkt formatieren (für NACHHER-Auswahl)
    selectTypeAndFormat: async (tab: EntryType) => {
        const state = get();
        
        // Wenn kein bereinigter Text da ist, nur Tab wechseln
        if (!state.cleanedText) {
            set({ activeTab: tab, preSelectedType: true });
            return;
        }
        
        set({ activeTab: tab, isFormatting: true, needsFormatting: false, buddyEmotion: 'thinking' });
        
        try {
            const formatted = await services.formatText(
                state.cleanedText,
                tab,
                state.context
            );
            
            set({ 
                formattedText: formatted,
                aiResponse: formatted,
                isFormatting: false,
                preSelectedType: true,
                buddyEmotion: 'idle',
                lastActivityTime: Date.now(),
            });
        } catch (error) {
            console.error('Format error:', error);
            set({ 
                isFormatting: false,
                buddyEmotion: 'confused',
                aiResponse: '❌ Fehler beim Formatieren: ' + (error as Error).message 
            });
        }
    },
    
    setPreSelectedType: (selected) => set({ preSelectedType: selected }),
    
    // Text Actions
    setOriginalText: (text) => set({ originalText: text, transcribedText: text, lastActivityTime: Date.now() }),
    setCleanedText: (text) => set({ cleanedText: text, lastActivityTime: Date.now() }),
    setFormattedText: (text) => set({ formattedText: text, aiResponse: text, lastActivityTime: Date.now() }),
    setTranscribedText: (text) => set({ transcribedText: text, originalText: text, lastActivityTime: Date.now() }),
    setAiResponse: (text) => set({ aiResponse: text, formattedText: text, lastActivityTime: Date.now() }),
    
    clearTexts: () => set({ 
        originalText: '', 
        cleanedText: '', 
        formattedText: '',
        transcribedText: '',
        aiResponse: '',
        currentEntry: null,
        needsFormatting: false,
        preSelectedType: false,
        activeTab: null,  // Typ zurücksetzen
        lastActivityTime: Date.now(),
    }),
    
    // Rubriken Actions
    setCategories: (categories) => set({ categories }),
    setSelectedCategoryId: (id) => set({ selectedCategoryId: id, lastActivityTime: Date.now() }),
    
    // Helper: Aktuell ausgewählte Rubrik holen
    getSelectedCategory: () => {
        const state = get();
        return state.categories.find(c => c.id === state.selectedCategoryId) || null;
    },
    
    fetchCategories: async () => {
        try {
            const response = await fetch('/api/categories');
            if (response.ok) {
                const data = await response.json();
                set({ categories: data.categories });
                
                // Default Rubrik setzen (erste)
                if (data.categories.length > 0 && !get().selectedCategoryId) {
                    set({ selectedCategoryId: data.categories[0].id });
                }
            }
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        }
    },
    
    addCategory: async (data) => {
        try {
            const response = await fetch('/api/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            
            if (response.ok) {
                const newCategory = await response.json();
                const categories = [...get().categories, newCategory];
                set({ categories });
                return newCategory;
            }
        } catch (error) {
            console.error('Failed to add category:', error);
        }
        return null;
    },
    
    deleteCategory: async (id) => {
        try {
            const response = await fetch(`/api/categories/${id}`, {
                method: 'DELETE',
            });
            
            if (response.ok) {
                // Rubrik wird archiviert, nicht gelöscht!
                const categories = get().categories.filter(c => c.id !== id);
                set({ categories });
                
                // Wenn gelöschte Rubrik ausgewählt war, erste auswählen
                if (get().selectedCategoryId === id && categories.length > 0) {
                    set({ selectedCategoryId: categories[0].id });
                }
                return true;
            }
        } catch (error) {
            console.error('Failed to delete category:', error);
        }
        return false;
    },
    
    // Entry Actions
    setCurrentEntry: (entry) => set({ currentEntry: entry }),
    
    // Context Actions
    setContext: (context) => set({ context }),
    fetchContext: async () => {
        try {
            const response = await fetch('/api/context');
            if (response.ok) {
                const data = await response.json();
                set({ context: data });
            }
        } catch (error) {
            console.error('Failed to fetch context:', error);
        }
    },
    
    // In Datenbank speichern
    saveEntry: async () => {
        const state = get();
        if (!state.cleanedText || !state.selectedCategoryId) {
            console.error('Kein Text oder Rubrik gewählt');
            return null;
        }
        
        // Rubrik-Name holen (bleibt erhalten, auch wenn Rubrik später gelöscht wird!)
        const selectedCategory = state.categories.find(c => c.id === state.selectedCategoryId);
        const categoryName = selectedCategory 
            ? `${selectedCategory.icon} ${selectedCategory.name}`
            : `Rubrik ${state.selectedCategoryId.slice(0, 8)}`;
        
        set({ isSaving: true, buddyEmotion: 'thinking' });
        
        try {
            const entry = await services.saveEntry({
                original_text: state.originalText,
                cleaned_text: state.cleanedText,
                formatted_text: state.formattedText || state.cleanedText,
                category_id: state.selectedCategoryId,
                category_name: categoryName,  // NEU: "💪 Fitness" etc.
                type: state.activeTab || 'note',  // Default: note wenn kein Typ
            });
            
            set({ 
                currentEntry: entry, 
                isSaving: false, 
                buddyEmotion: 'happy',
                lastActivityTime: Date.now(),
            });
            
            // Nach 2 Sekunden zurück zu idle
            setTimeout(() => {
                const currentState = get();
                if (currentState.buddyEmotion === 'happy') {
                    set({ buddyEmotion: 'idle' });
                }
            }, 2000);
            
            console.log(`✅ Eintrag gespeichert in "${categoryName}":`, entry.id);
            return entry;
        } catch (error) {
            console.error('Failed to save entry:', error);
            set({ isSaving: false, buddyEmotion: 'confused' });
        }
        
        return null;
    },
}));
