// =============================================================================
// API: /api/entries/[id]
// GET    - Eintrag laden
// PUT    - Eintrag aktualisieren
// DELETE - Eintrag löschen
// =============================================================================

import { NextResponse } from 'next/server';
import { getEntryById, updateEntry, deleteEntry } from '@/lib/db/entries';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const entry = await getEntryById(id);
    
    if (!entry) {
      return NextResponse.json(
        { error: 'Eintrag nicht gefunden' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ entry });
  } catch (error) {
    console.error('❌ Fehler beim Laden des Eintrags:', error);
    return NextResponse.json(
      { error: 'Eintrag konnte nicht geladen werden' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const updates = await request.json();
    
    const entry = await updateEntry(id, updates);
    
    if (!entry) {
      return NextResponse.json(
        { error: 'Eintrag nicht gefunden' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ entry });
  } catch (error) {
    console.error('❌ Fehler beim Aktualisieren des Eintrags:', error);
    return NextResponse.json(
      { error: 'Eintrag konnte nicht aktualisiert werden' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const success = await deleteEntry(id);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Eintrag nicht gefunden' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('❌ Fehler beim Löschen des Eintrags:', error);
    return NextResponse.json(
      { error: 'Eintrag konnte nicht gelöscht werden' },
      { status: 500 }
    );
  }
}
