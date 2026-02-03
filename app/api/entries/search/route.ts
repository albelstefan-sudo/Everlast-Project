// =============================================================================
// API: /api/entries/search
// POST - Semantische Suche durchführen
// =============================================================================

import { NextResponse } from 'next/server';
import { searchEntries } from '@/lib/db/entries';

export async function POST(request: Request) {
  try {
    const { query, limit = 10 } = await request.json();
    
    if (!query || query.trim() === '') {
      return NextResponse.json(
        { error: 'Suchanfrage erforderlich' },
        { status: 400 }
      );
    }
    
    const results = await searchEntries(query, limit);
    
    return NextResponse.json({ results });
  } catch (error) {
    console.error('❌ Fehler bei der Suche:', error);
    return NextResponse.json(
      { error: 'Suche konnte nicht durchgeführt werden' },
      { status: 500 }
    );
  }
}
