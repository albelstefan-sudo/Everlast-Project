// =============================================================================
// API: /api/export
// POST - Suchergebnisse als Markdown exportieren
// =============================================================================

import { NextResponse } from 'next/server';
import { Entry, EntryType } from '@/lib/db/types';

interface ExportRequest {
  entries: Entry[];
  filters: {
    dateFrom?: string;
    dateTo?: string;
    categoryName?: string;
    type?: EntryType;
    query?: string;
  };
  includeOriginal: boolean;
  includeCleaned: boolean;
  includeFormatted: boolean;
}

const TYPE_LABELS: Record<EntryType, string> = {
  email: '📧 Email',
  note: '📝 Notiz',
  calendar: '📅 Termin',
  todo: '✅ To-Do',
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('de-DE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function POST(request: Request) {
  try {
    const { entries, filters, includeOriginal, includeCleaned, includeFormatted }: ExportRequest = 
      await request.json();
    
    // Markdown erstellen
    let markdown = `# 🔍 B.U.D.D.Y. Suchergebnisse\n\n`;
    markdown += `**Exportiert am:** ${formatDate(new Date().toISOString())}\n\n`;
    
    // Filter-Zusammenfassung
    markdown += `## 📋 Suchfilter\n\n`;
    
    if (filters.dateFrom || filters.dateTo) {
      const from = filters.dateFrom ? new Date(filters.dateFrom).toLocaleDateString('de-DE') : 'Anfang';
      const to = filters.dateTo ? new Date(filters.dateTo).toLocaleDateString('de-DE') : 'Heute';
      markdown += `- **Zeitraum:** ${from} bis ${to}\n`;
    }
    
    if (filters.categoryName) {
      markdown += `- **Rubrik:** ${filters.categoryName}\n`;
    }
    
    if (filters.type) {
      markdown += `- **Kategorie:** ${TYPE_LABELS[filters.type]}\n`;
    }
    
    if (filters.query) {
      markdown += `- **Suchbegriff:** "${filters.query}"\n`;
    }
    
    markdown += `\n**${entries.length} Ergebnisse gefunden**\n\n`;
    markdown += `---\n\n`;
    
    // Einträge
    markdown += `## 📄 Einträge\n\n`;
    
    for (const entry of entries) {
      markdown += `### ${entry.category_name || 'Ohne Rubrik'} | ${TYPE_LABELS[entry.type]}\n`;
      markdown += `📅 ${formatDate(entry.created_at)}\n\n`;
      
      if (includeOriginal && entry.original_text) {
        markdown += `#### 🎤 Original-Transkription\n`;
        markdown += `> ${entry.original_text}\n\n`;
      }
      
      if (includeCleaned && entry.cleaned_text) {
        markdown += `#### ✨ Bereinigter Text\n`;
        markdown += `${entry.cleaned_text}\n\n`;
      }
      
      if (includeFormatted && entry.formatted_text) {
        markdown += `#### 📝 Formatierter Text\n`;
        markdown += `${entry.formatted_text}\n\n`;
      }
      
      markdown += `---\n\n`;
    }
    
    // Footer
    markdown += `\n---\n`;
    markdown += `*Erstellt mit B.U.D.D.Y. - Brainy Utility for Daily Dictation & Yielding*\n`;
    
    // Dateiname generieren
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const filename = `buddy-export-${dateStr}-${timeStr}.md`;
    
    return NextResponse.json({
      markdown,
      filename,
      entryCount: entries.length,
    });
    
  } catch (error) {
    console.error('❌ Export-Fehler:', error);
    return NextResponse.json(
      { error: 'Export fehlgeschlagen' },
      { status: 500 }
    );
  }
}
