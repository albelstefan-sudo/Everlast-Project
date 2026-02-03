// =============================================================================
// B.U.D.D.Y. - Rubriken CRUD (mit Tonalität)
// =============================================================================

import { v4 as uuidv4 } from 'uuid';
import { getOrCreateTable, tableExists } from './index';
import { Category, DEFAULT_CATEGORIES, TonalityPreset } from './types';

const TABLE_NAME = 'categories';

/**
 * Rubriken-Tabelle initialisieren (mit Standard-Rubriken)
 */
export async function initCategories(): Promise<void> {
  const exists = await tableExists(TABLE_NAME);
  
  if (!exists) {
    console.log('📁 Erstelle Standard-Rubriken...');
    const now = new Date().toISOString();
    
    const categories = DEFAULT_CATEGORIES.map(cat => ({
      ...cat,
      id: uuidv4(),
      created_at: now,
    })) as Category[];
    
    await getOrCreateTable(TABLE_NAME, categories);
    console.log(`✅ ${categories.length} Standard-Rubriken erstellt`);
  }
}

/**
 * Alle aktiven Rubriken laden (nicht archivierte)
 */
export async function getAllCategories(): Promise<Category[]> {
  await initCategories();
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  const results = await table.query().toArray();
  
  return results
    .filter(c => !c.archived)
    .sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * Alle Rubriken laden (inkl. archivierte)
 */
export async function getAllCategoriesIncludingArchived(): Promise<Category[]> {
  await initCategories();
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  const results = await table.query().toArray();
  
  return results.sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * Rubrik nach ID laden
 */
export async function getCategoryById(id: string): Promise<Category | null> {
  await initCategories();
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  const results = await table
    .query()
    .where(`id = '${id}'`)
    .toArray();
  
  return results[0] || null;
}

/**
 * Neue Rubrik erstellen (mit Tonalität)
 */
export async function createCategory(
  name: string,
  icon: string,
  color: string,
  tonality: TonalityPreset = 'casual',
  tonality_custom: string = '',
  temperature: number = 0.5
): Promise<Category> {
  await initCategories();
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  
  // Höchste sort_order finden
  const all = await getAllCategoriesIncludingArchived();
  const maxOrder = all.reduce((max, c) => Math.max(max, c.sort_order), -1);
  
  const category: Category = {
    id: uuidv4(),
    name,
    icon,
    color,
    created_at: new Date().toISOString(),
    sort_order: maxOrder + 1,
    archived: false,
    tonality,
    tonality_custom,
    temperature: Math.max(0, Math.min(1, temperature)), // Clamp 0-1
  };
  
  await table.add([category]);
  console.log(`✨ Rubrik erstellt: ${icon} ${name} (Tonalität: ${tonality}, Temp: ${temperature})`);
  
  return category;
}

/**
 * Rubrik aktualisieren (inkl. Tonalität)
 */
export async function updateCategory(
  id: string,
  updates: Partial<Pick<Category, 'name' | 'icon' | 'color' | 'sort_order' | 'tonality' | 'tonality_custom' | 'temperature'>>
): Promise<Category | null> {
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  
  const current = await getCategoryById(id);
  if (!current) return null;
  
  const updated: Category = { ...current, ...updates };
  
  // Temperature clampen
  if (updates.temperature !== undefined) {
    updated.temperature = Math.max(0, Math.min(1, updates.temperature));
  }
  
  await table.delete(`id = '${id}'`);
  await table.add([updated]);
  
  console.log(`✏️ Rubrik aktualisiert: ${updated.icon} ${updated.name}`);
  return updated;
}

/**
 * Rubrik archivieren
 */
export async function archiveCategory(id: string): Promise<boolean> {
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  
  const category = await getCategoryById(id);
  if (!category) return false;
  
  const archived: Category = { ...category, archived: true };
  
  await table.delete(`id = '${id}'`);
  await table.add([archived]);
  
  console.log(`📦 Rubrik archiviert: ${category.icon} ${category.name}`);
  return true;
}

/**
 * Rubrik wiederherstellen
 */
export async function unarchiveCategory(id: string): Promise<boolean> {
  const table = await getOrCreateTable<Category>(TABLE_NAME);
  
  const category = await getCategoryById(id);
  if (!category) return false;
  
  const unarchived: Category = { ...category, archived: false };
  
  await table.delete(`id = '${id}'`);
  await table.add([unarchived]);
  
  console.log(`📂 Rubrik wiederhergestellt: ${category.icon} ${category.name}`);
  return true;
}

/**
 * Rubrik löschen (archiviert stattdessen)
 */
export async function deleteCategory(id: string): Promise<boolean> {
  return archiveCategory(id);
}
