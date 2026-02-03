// =============================================================================
// B.U.D.D.Y. - Einträge CRUD + Vektorsuche
// =============================================================================

import { v4 as uuidv4 } from 'uuid';
import { getOrCreateTable, tableExists, getDatabase } from './index';
import { Entry, EntryWithEmbedding, EntryType, SearchResult } from './types';
import { generateEmbedding, EMBEDDING_DIMENSIONS } from './embeddings';
import { getCategoryById } from './categories';

const TABLE_NAME = 'entries';

/**
 * Einträge-Tabelle initialisieren
 */
export async function initEntries(): Promise<void> {
  const exists = await tableExists(TABLE_NAME);
  
  if (!exists) {
    console.log('📝 Erstelle Einträge-Tabelle...');
    
    // Dummy-Eintrag zum Erstellen der Tabelle (wird danach gelöscht)
    const dummyEmbedding = new Array(EMBEDDING_DIMENSIONS).fill(0);
    const dummyEntry: EntryWithEmbedding = {
      id: 'INIT_DUMMY',
      original_text: '',
      cleaned_text: '',
      formatted_text: '',
      category_id: '',
      category_name: '',  // NEU
      type: 'note',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      embedding: dummyEmbedding,
    };
    
    const table = await getOrCreateTable(TABLE_NAME, [dummyEntry]);
    await table.delete(`id = 'INIT_DUMMY'`);
    
    console.log('✅ Einträge-Tabelle erstellt');
  }
}

/**
 * Neuen Eintrag erstellen (mit automatischem Embedding)
 * 
 * @param categoryName - "💪 Fitness" - wird gespeichert, damit die Info
 *                       erhalten bleibt, auch wenn die Rubrik später gelöscht wird!
 */
export async function createEntry(
  originalText: string,
  cleanedText: string,
  formattedText: string,
  categoryId: string,
  categoryName: string,  // NEU: z.B. "💪 Fitness"
  type: EntryType
): Promise<Entry> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  // Embedding generieren (basierend auf bereinigtem Text)
  console.log('🧮 Generiere Embedding...');
  const embedding = await generateEmbedding(cleanedText);
  
  const now = new Date().toISOString();
  const entry: EntryWithEmbedding = {
    id: uuidv4(),
    original_text: originalText,
    cleaned_text: cleanedText,
    formatted_text: formattedText,
    category_id: categoryId,
    category_name: categoryName,  // NEU: Bleibt erhalten!
    type,
    created_at: now,
    updated_at: now,
    embedding,
  };
  
  await table.add([entry]);
  console.log(`✨ Eintrag erstellt in Rubrik "${categoryName}": ${entry.id}`);
  
  // Embedding nicht zurückgeben (ist groß)
  const { embedding: _, ...entryWithoutEmbedding } = entry;
  return entryWithoutEmbedding;
}

/**
 * Eintrag nach ID laden
 */
export async function getEntryById(id: string): Promise<Entry | null> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  const results = await table
    .query()
    .where(`id = '${id}'`)
    .toArray();
  
  if (results.length === 0) return null;
  
  const { embedding: _, ...entry } = results[0];
  return entry;
}

/**
 * Alle Einträge laden (nach Datum sortiert, neueste zuerst)
 */
export async function getAllEntries(limit = 100): Promise<Entry[]> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  const results = await table
    .query()
    .limit(limit)
    .toArray();
  
  // Nach Datum sortieren und Embeddings entfernen
  return results
    .map(({ embedding: _, ...entry }) => entry)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

/**
 * Einträge nach Rubrik laden
 */
export async function getEntriesByCategory(categoryId: string, limit = 50): Promise<Entry[]> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  const results = await table
    .query()
    .where(`category_id = '${categoryId}'`)
    .limit(limit)
    .toArray();
  
  return results
    .map(({ embedding: _, ...entry }) => entry)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

/**
 * Einträge nach Rubrik-Namen suchen (auch gelöschte Rubriken!)
 */
export async function getEntriesByCategoryName(categoryName: string, limit = 50): Promise<Entry[]> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  const results = await table
    .query()
    .where(`category_name LIKE '%${categoryName}%'`)
    .limit(limit)
    .toArray();
  
  return results
    .map(({ embedding: _, ...entry }) => entry)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

/**
 * Semantische Suche (Vektorsuche!)
 * Das ist die Magie: Findet ähnliche Einträge basierend auf Bedeutung
 */
export async function searchEntries(
  query: string,
  limit = 10
): Promise<SearchResult[]> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  // Embedding für Suchanfrage generieren
  console.log('🔍 Suche:', query);
  const queryEmbedding = await generateEmbedding(query);
  
  // Vektorsuche durchführen
  const results = await table
    .vectorSearch(queryEmbedding)
    .limit(limit)
    .toArray();
  
  // Ergebnisse aufbereiten
  const searchResults: SearchResult[] = [];
  
  for (const result of results) {
    const { embedding: _, _distance, ...entry } = result as EntryWithEmbedding & { _distance: number };
    
    // Score berechnen (0-1, höher = besser)
    // LanceDB gibt Distanz zurück, wir wandeln in Ähnlichkeit um
    const score = 1 / (1 + _distance);
    
    // Kategorie laden (falls noch existent)
    const category = await getCategoryById(entry.category_id);
    
    searchResults.push({
      entry,
      score,
      category: category || undefined,
    });
  }
  
  return searchResults;
}

/**
 * Eintrag löschen
 */
export async function deleteEntry(id: string): Promise<boolean> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  const entry = await getEntryById(id);
  if (!entry) return false;
  
  await table.delete(`id = '${id}'`);
  console.log(`🗑️ Eintrag gelöscht: ${id}`);
  
  return true;
}

/**
 * Eintrag aktualisieren (z.B. andere Formatierung)
 */
export async function updateEntry(
  id: string,
  updates: Partial<Pick<Entry, 'formatted_text' | 'type' | 'category_id' | 'category_name'>>
): Promise<Entry | null> {
  await initEntries();
  const table = await getOrCreateTable<EntryWithEmbedding>(TABLE_NAME);
  
  // Aktuellen Eintrag mit Embedding laden
  const results = await table
    .query()
    .where(`id = '${id}'`)
    .toArray();
  
  if (results.length === 0) return null;
  
  const current = results[0];
  const updated: EntryWithEmbedding = {
    ...current,
    ...updates,
    updated_at: new Date().toISOString(),
  };
  
  // Update: Löschen + Neu einfügen
  await table.delete(`id = '${id}'`);
  await table.add([updated]);
  
  console.log(`✏️ Eintrag aktualisiert: ${id}`);
  
  const { embedding: _, ...entryWithoutEmbedding } = updated;
  return entryWithoutEmbedding;
}

/**
 * Statistiken
 */
export async function getEntryStats(): Promise<{
  total: number;
  byType: Record<EntryType, number>;
  byCategory: Record<string, number>;
  byCategoryName: Record<string, number>;  // NEU: Nach Rubrik-Namen
}> {
  const entries = await getAllEntries(1000);
  
  const byType: Record<string, number> = {
    email: 0,
    note: 0,
    calendar: 0,
    todo: 0,
  };
  
  const byCategory: Record<string, number> = {};
  const byCategoryName: Record<string, number> = {};
  
  for (const entry of entries) {
    byType[entry.type] = (byType[entry.type] || 0) + 1;
    byCategory[entry.category_id] = (byCategory[entry.category_id] || 0) + 1;
    
    // Nach Rubrik-Namen (inkl. gelöschte Rubriken)
    if (entry.category_name) {
      byCategoryName[entry.category_name] = (byCategoryName[entry.category_name] || 0) + 1;
    }
  }
  
  return {
    total: entries.length,
    byType: byType as Record<EntryType, number>,
    byCategory,
    byCategoryName,
  };
}
