// =============================================================================
// API: /api/categories/[id]
// DELETE - Kategorie löschen
// =============================================================================

import { NextResponse } from 'next/server';
import { deleteCategory } from '@/lib/db/categories';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Kategorie-ID erforderlich' },
        { status: 400 }
      );
    }
    
    await deleteCategory(id);
    
    return NextResponse.json({ 
      success: true,
      message: `Kategorie ${id} gelöscht` 
    });
  } catch (error) {
    console.error('❌ Fehler beim Löschen der Kategorie:', error);
    return NextResponse.json(
      { error: 'Kategorie konnte nicht gelöscht werden' },
      { status: 500 }
    );
  }
}
