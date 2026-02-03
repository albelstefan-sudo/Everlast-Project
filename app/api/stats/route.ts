// =============================================================================
// API: /api/stats
// GET - Statistiken über alle Einträge
// =============================================================================

import { NextResponse } from 'next/server';
import { getAllEntries } from '@/lib/db/entries';
import { getAllCategories } from '@/lib/db/categories';

export async function GET() {
  try {
    // Alle Einträge laden (bis zu 1000 für Statistik)
    const entries = await getAllEntries(1000);
    const categories = await getAllCategories();
    
    // Basis-Statistiken
    const total = entries.length;
    
    // Heute und diese Woche berechnen
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = now.getTime() - (7 * 24 * 60 * 60 * 1000);
    
    const today = entries.filter(e => new Date(e.created_at).getTime() >= todayStart).length;
    const thisWeek = entries.filter(e => new Date(e.created_at).getTime() >= weekAgo).length;
    
    // Nach Typ gruppieren
    const byType = {
      email: entries.filter(e => e.type === 'email').length,
      note: entries.filter(e => e.type === 'note').length,
      calendar: entries.filter(e => e.type === 'calendar').length,
      todo: entries.filter(e => e.type === 'todo').length,
    };
    
    // Nach Kategorie gruppieren
    const byCategoryMap = new Map<string, { name: string; count: number; color: string }>();
    
    entries.forEach(entry => {
      const catId = entry.category_id;
      const category = categories.find(c => c.id === catId);
      
      if (byCategoryMap.has(catId)) {
        byCategoryMap.get(catId)!.count++;
      } else {
        byCategoryMap.set(catId, {
          name: entry.category_name || category?.name || 'Unbekannt',
          count: 1,
          color: category?.color || '#00FFFF',
        });
      }
    });
    
    // Nach Anzahl sortieren
    const byCategory = Array.from(byCategoryMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // Top 5
    
    // Aktivität der letzten 7 Tage (für Chart)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(now);
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);
      
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);
      
      const count = entries.filter(e => {
        const entryDate = new Date(e.created_at).getTime();
        return entryDate >= dayStart.getTime() && entryDate <= dayEnd.getTime();
      }).length;
      
      last7Days.push({
        day: dayStart.toLocaleDateString('de-DE', { weekday: 'short' }),
        count,
      });
    }
    
    return NextResponse.json({
      total,
      today,
      thisWeek,
      byType,
      byCategory,
      last7Days,
    });
  } catch (error) {
    console.error('❌ Fehler beim Laden der Statistiken:', error);
    return NextResponse.json(
      { error: 'Statistiken konnten nicht geladen werden' },
      { status: 500 }
    );
  }
}
