// =============================================================================
// API: /api/search
// POST - Erweiterte Suche mit optionalen Filtern
// =============================================================================

import { NextResponse } from 'next/server';
import { getOrCreateTable } from '@/lib/db';
import { EntryWithEmbedding, Entry, EntryType } from '@/lib/db/types';
import { generateEmbedding } from '@/lib/db/embeddings';

interface SearchFilters {
  // Zeitraum (optional)
  dateFrom?: string;  // ISO date
  dateTo?: string;    // ISO date
  
  // Rubrik (optional)
  categoryId?: string;
  categoryName?: string;  // Für archivierte Rubriken
  
  // Kategorie (optional)
  type?: EntryType;
  
  // Suchbegriff (optional)
  query?: string;
  
  // In welchem Feld suchen (optional, default: alle)
  searchIn?: 'all' | 'original' | 'cleaned' | 'formatted';
  
  // Pagination
  page?: number;
  limit?: number;
}

export async function POST(request: Request) {
  try {
    const filters: SearchFilters = await request.json();
    
    // Validierung: Mindestens 1 Filter muss gesetzt sein
    const hasDateFilter = filters.dateFrom || filters.dateTo;
    const hasCategoryFilter = filters.categoryId || filters.categoryName;
    const hasTypeFilter = filters.type;
    const hasQueryFilter = filters.query && filters.query.trim().length > 0;
    
    if (!hasDateFilter && !hasCategoryFilter && !hasTypeFilter && !hasQueryFilter) {
      return NextResponse.json(
        { 
          error: 'Bitte mindestens einen Suchfilter angeben',
          code: 'NO_FILTERS'
        },
        { status: 400 }
      );
    }
    
    console.log('🔍 Suche mit Filtern:', filters);
    
    const table = await getOrCreateTable<EntryWithEmbedding>('entries');
    
    // Alle Einträge laden (LanceDB hat limitierte WHERE-Unterstützung)
    let results = await table.query().limit(10000).toArray();
    
    // Filter anwenden
    let filtered = results.map(({ embedding: _, ...entry }) => entry as Entry);
    
    // 1. Zeitraum-Filter
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom);
      from.setHours(0, 0, 0, 0);
      filtered = filtered.filter(e => new Date(e.created_at) >= from);
    }
    
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      filtered = filtered.filter(e => new Date(e.created_at) <= to);
    }
    
    // 2. Rubrik-Filter (category_id ODER category_name)
    if (filters.categoryId) {
      filtered = filtered.filter(e => e.category_id === filters.categoryId);
    }
    
    if (filters.categoryName) {
      // Suche auch in archivierten Rubriken nach Name
      filtered = filtered.filter(e => 
        e.category_name?.toLowerCase().includes(filters.categoryName!.toLowerCase())
      );
    }
    
    // 3. Kategorie-Filter (email/note/calendar/todo)
    if (filters.type) {
      filtered = filtered.filter(e => e.type === filters.type);
    }
    
    // 4. Suchbegriff-Filter
    if (filters.query && filters.query.trim()) {
      const query = filters.query.toLowerCase().trim();
      const searchIn = filters.searchIn || 'all';
      
      filtered = filtered.filter(e => {
        switch (searchIn) {
          case 'original':
            return e.original_text.toLowerCase().includes(query);
          case 'cleaned':
            return e.cleaned_text.toLowerCase().includes(query);
          case 'formatted':
            return e.formatted_text.toLowerCase().includes(query);
          case 'all':
          default:
            return (
              e.original_text.toLowerCase().includes(query) ||
              e.cleaned_text.toLowerCase().includes(query) ||
              e.formatted_text.toLowerCase().includes(query)
            );
        }
      });
    }
    
    // Nach Datum sortieren (neueste zuerst)
    filtered.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const totalResults = filtered.length;
    const totalPages = Math.ceil(totalResults / limit);
    const startIndex = (page - 1) * limit;
    const paginatedResults = filtered.slice(startIndex, startIndex + limit);
    
    console.log(`✅ Gefunden: ${totalResults} Ergebnisse (Seite ${page}/${totalPages})`);
    
    return NextResponse.json({
      results: paginatedResults,
      pagination: {
        page,
        limit,
        totalResults,
        totalPages,
        hasMore: page < totalPages,
      },
      filters: {
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        categoryId: filters.categoryId,
        categoryName: filters.categoryName,
        type: filters.type,
        query: filters.query,
        searchIn: filters.searchIn,
      }
    });
    
  } catch (error) {
    console.error('❌ Suchfehler:', error);
    return NextResponse.json(
      { error: 'Suche fehlgeschlagen' },
      { status: 500 }
    );
  }
}
