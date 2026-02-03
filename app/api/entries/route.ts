// =============================================================================
// API: /api/entries
// GET  - Alle Einträge laden
// POST - Neuen Eintrag erstellen
// =============================================================================

import { NextResponse } from 'next/server';
import { getAllEntries, getEntriesByCategory, createEntry } from '@/lib/db/entries';
import { EntryType } from '@/lib/db/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('category');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    const entries = categoryId
      ? await getEntriesByCategory(categoryId, limit)
      : await getAllEntries(limit);
    
    return NextResponse.json({ entries });
  } catch (error) {
    console.error('❌ Fehler beim Laden der Einträge:', error);
    return NextResponse.json(
      { error: 'Einträge konnten nicht geladen werden' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const {
      original_text,
      cleaned_text,
      formatted_text,
      category_id,
      category_name,  // NEU: "💪 Fitness" - bleibt erhalten!
      type
    } = await request.json();
    
    if (!original_text || !cleaned_text || !category_id || !type) {
      return NextResponse.json(
        { error: 'Fehlende Pflichtfelder' },
        { status: 400 }
      );
    }
    
    // Falls kein category_name mitgegeben wurde, erstelle einen Fallback
    const finalCategoryName = category_name || `Rubrik ${category_id.slice(0, 8)}`;
    
    const entry = await createEntry(
      original_text,
      cleaned_text,
      formatted_text || cleaned_text,
      category_id,
      finalCategoryName,  // NEU
      type as EntryType
    );
    
    return NextResponse.json({ entry });
  } catch (error) {
    console.error('❌ Fehler beim Erstellen des Eintrags:', error);
    return NextResponse.json(
      { error: 'Eintrag konnte nicht erstellt werden' },
      { status: 500 }
    );
  }
}
