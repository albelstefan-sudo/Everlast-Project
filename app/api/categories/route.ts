// =============================================================================
// API: /api/categories
// GET  - Alle Rubriken laden
// POST - Neue Rubrik erstellen (mit Tonalität)
// =============================================================================

import { NextResponse } from 'next/server';
import { getAllCategories, getAllCategoriesIncludingArchived, createCategory } from '@/lib/db/categories';
import { TonalityPreset } from '@/lib/db/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get('includeArchived') === 'true';
    
    const categories = includeArchived 
      ? await getAllCategoriesIncludingArchived()
      : await getAllCategories();
      
    return NextResponse.json({ categories });
  } catch (error) {
    console.error('❌ Fehler beim Laden der Rubriken:', error);
    return NextResponse.json(
      { error: 'Rubriken konnten nicht geladen werden' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { 
      name, 
      icon, 
      color,
      tonality = 'casual',
      tonality_custom = '',
      temperature = 0.5 
    } = await request.json();
    
    if (!name || !icon) {
      return NextResponse.json(
        { error: 'Name und Icon sind erforderlich' },
        { status: 400 }
      );
    }
    
    // Tonality validieren
    const validTonalities: TonalityPreset[] = ['professional', 'casual', 'minimal', 'creative', 'bullet_points', 'custom'];
    const validTonality = validTonalities.includes(tonality) ? tonality : 'casual';
    
    // Temperature validieren
    const validTemp = Math.max(0, Math.min(1, Number(temperature) || 0.5));
    
    const category = await createCategory(
      name,
      icon,
      color || '#6B7280',
      validTonality,
      tonality_custom,
      validTemp
    );
    
    console.log(`✅ Neue Rubrik erstellt: ${icon} ${name} (${validTonality}, temp=${validTemp})`);
    
    return NextResponse.json(category);
  } catch (error) {
    console.error('❌ Fehler beim Erstellen der Rubrik:', error);
    return NextResponse.json(
      { error: 'Rubrik konnte nicht erstellt werden' },
      { status: 500 }
    );
  }
}
