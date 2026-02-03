// =============================================================================
// API: /api/categories/[id]/restore
// POST - Archivierte Rubrik wiederherstellen
// =============================================================================

import { NextResponse } from 'next/server';
import { unarchiveCategory } from '@/lib/db/categories';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    await unarchiveCategory(id);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Rubrik wiederhergestellt' 
    });
  } catch (error) {
    console.error('❌ Fehler beim Wiederherstellen:', error);
    return NextResponse.json(
      { error: 'Rubrik konnte nicht wiederhergestellt werden' },
      { status: 500 }
    );
  }
}
