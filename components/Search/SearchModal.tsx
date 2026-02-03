'use client';

import { useState, useEffect } from 'react';
import { 
  Search, X, Calendar, FolderOpen, Tag, FileText, Download,
  ChevronLeft, ChevronRight, AlertCircle, Eye, Mail, StickyNote,
  CalendarDays, CheckSquare
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { Entry, EntryType, Category } from '@/lib/db/types';

interface SearchFilters {
  dateFrom: string;
  dateTo: string;
  categoryId: string;
  type: string;
  query: string;
  searchIn: 'all' | 'original' | 'cleaned' | 'formatted';
}

interface SearchResult {
  results: Entry[];
  pagination: {
    page: number;
    limit: number;
    totalResults: number;
    totalPages: number;
    hasMore: boolean;
  };
}

const TYPE_OPTIONS = [
  { value: '', label: 'Alle Kategorien', icon: Tag },
  { value: 'email', label: '📧 Email', icon: Mail },
  { value: 'note', label: '📝 Notiz', icon: StickyNote },
  { value: 'calendar', label: '📅 Termin', icon: CalendarDays },
  { value: 'todo', label: '✅ To-Do', icon: CheckSquare },
];

const SEARCH_IN_OPTIONS = [
  { value: 'all', label: 'Alle Felder' },
  { value: 'original', label: 'Original-Text' },
  { value: 'cleaned', label: 'Bereinigter Text' },
  { value: 'formatted', label: 'Formatierter Text' },
];

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const { categories } = useStore();
  
  // Filter-State
  const [filters, setFilters] = useState<SearchFilters>({
    dateFrom: '',
    dateTo: '',
    categoryId: '',
    type: '',
    query: '',
    searchIn: 'all',
  });
  
  // Ergebnis-State
  const [results, setResults] = useState<Entry[]>([]);
  const [pagination, setPagination] = useState<SearchResult['pagination'] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNoFilterWarning, setShowNoFilterWarning] = useState(false);
  
  // Detail-Ansicht
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  
  // Export-Optionen
  const [exportOptions, setExportOptions] = useState({
    includeOriginal: true,
    includeCleaned: true,
    includeFormatted: true,
  });
  
  // Reset bei Schließen
  useEffect(() => {
    if (!isOpen) {
      setResults([]);
      setPagination(null);
      setError(null);
      setSelectedEntry(null);
    }
  }, [isOpen]);
  
  // Prüfen ob mindestens ein Filter gesetzt ist
  const hasAnyFilter = () => {
    return (
      filters.dateFrom ||
      filters.dateTo ||
      filters.categoryId ||
      filters.type ||
      filters.query.trim()
    );
  };
  
  // Suche ausführen
  const handleSearch = async (page = 1) => {
    if (!hasAnyFilter()) {
      setShowNoFilterWarning(true);
      return;
    }
    
    setShowNoFilterWarning(false);
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...filters,
          categoryId: filters.categoryId || undefined,
          type: filters.type || undefined,
          page,
          limit: 10,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        if (data.code === 'NO_FILTERS') {
          setShowNoFilterWarning(true);
        } else {
          setError(data.error || 'Suche fehlgeschlagen');
        }
        return;
      }
      
      setResults(data.results);
      setPagination(data.pagination);
      
    } catch (err) {
      setError('Verbindungsfehler');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Export als Markdown
  const handleExport = async () => {
    if (results.length === 0) return;
    
    try {
      // Alle Ergebnisse für Export holen (ohne Pagination)
      const allResults = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...filters,
          categoryId: filters.categoryId || undefined,
          type: filters.type || undefined,
          page: 1,
          limit: 10000, // Alle
        }),
      }).then(r => r.json());
      
      // Export generieren
      const selectedCategory = categories.find(c => c.id === filters.categoryId);
      
      const exportResponse = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: allResults.results,
          filters: {
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            categoryName: selectedCategory?.name,
            type: filters.type,
            query: filters.query,
          },
          ...exportOptions,
        }),
      });
      
      const { markdown, filename } = await exportResponse.json();
      
      // Download
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      
    } catch (err) {
      setError('Export fehlgeschlagen');
    }
  };
  
  // Filter zurücksetzen
  const resetFilters = () => {
    setFilters({
      dateFrom: '',
      dateTo: '',
      categoryId: '',
      type: '',
      query: '',
      searchIn: 'all',
    });
    setResults([]);
    setPagination(null);
    setShowNoFilterWarning(false);
  };
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a1a2e] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-cyan-500/30">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <Search className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-semibold text-white">Erweiterte Suche</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        
        {/* Filter-Bereich */}
        <div className="p-4 border-b border-cyan-500/20 space-y-4">
          
          {/* Zeile 1: Zeitraum */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-cyan-400">
              <Calendar className="w-5 h-5" />
              <span className="text-sm font-medium">Zeitraum:</span>
            </div>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
              className="bg-[#0a0a1a] border border-cyan-500/30 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none"
            />
            <span className="text-gray-500">bis</span>
            <input
              type="date"
              value={filters.dateTo}
              onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))}
              className="bg-[#0a0a1a] border border-cyan-500/30 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none"
            />
          </div>
          
          {/* Zeile 2: Rubrik & Kategorie */}
          <div className="flex items-center gap-4">
            {/* Rubrik */}
            <div className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-cyan-400" />
              <select
                value={filters.categoryId}
                onChange={e => setFilters(f => ({ ...f, categoryId: e.target.value }))}
                className="bg-[#0a0a1a] border border-cyan-500/30 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none min-w-[180px]"
              >
                <option value="">Alle Rubriken</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Kategorie */}
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-cyan-400" />
              <select
                value={filters.type}
                onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}
                className="bg-[#0a0a1a] border border-cyan-500/30 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none min-w-[180px]"
              >
                {TYPE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          {/* Zeile 3: Suchbegriff */}
          <div className="flex items-center gap-4">
            <div className="flex-1 flex items-center gap-2">
              <FileText className="w-5 h-5 text-cyan-400" />
              <input
                type="text"
                value={filters.query}
                onChange={e => setFilters(f => ({ ...f, query: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="Suchbegriff eingeben..."
                className="flex-1 bg-[#0a0a1a] border border-cyan-500/30 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            
            {/* Suchen in */}
            <select
              value={filters.searchIn}
              onChange={e => setFilters(f => ({ ...f, searchIn: e.target.value as any }))}
              className="bg-[#0a0a1a] border border-cyan-500/30 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none"
            >
              {SEARCH_IN_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Buttons */}
          <div className="flex items-center justify-between">
            <button
              onClick={resetFilters}
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Filter zurücksetzen
            </button>
            
            <div className="flex items-center gap-3">
              {results.length > 0 && (
                <button
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Als Markdown exportieren
                </button>
              )}
              
              <button
                onClick={() => handleSearch()}
                disabled={isLoading}
                className="flex items-center gap-2 px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <Search className="w-4 h-4" />
                {isLoading ? 'Suche...' : 'Suchen'}
              </button>
            </div>
          </div>
          
          {/* Warnung: Keine Filter */}
          {showNoFilterWarning && (
            <div className="flex items-center gap-3 p-3 bg-amber-500/20 border border-amber-500/50 rounded-lg">
              <AlertCircle className="w-5 h-5 text-amber-400" />
              <span className="text-amber-200 text-sm">
                Bitte gib mindestens einen Suchfilter an (Zeitraum, Rubrik, Kategorie oder Suchbegriff).
              </span>
            </div>
          )}
          
          {/* Fehler */}
          {error && (
            <div className="flex items-center gap-3 p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-200 text-sm">{error}</span>
            </div>
          )}
        </div>
        
        {/* Ergebnisse */}
        <div className="flex-1 overflow-y-auto p-4">
          {pagination && (
            <div className="mb-4 text-sm text-gray-400">
              📊 {pagination.totalResults} Ergebnisse gefunden
              {pagination.totalPages > 1 && ` (Seite ${pagination.page} von ${pagination.totalPages})`}
            </div>
          )}
          
          {results.length === 0 && pagination && (
            <div className="text-center py-12 text-gray-500">
              Keine Einträge gefunden
            </div>
          )}
          
          {results.length === 0 && !pagination && (
            <div className="text-center py-12 text-gray-500">
              Gib Suchkriterien ein und klicke auf "Suchen"
            </div>
          )}
          
          {/* Ergebnis-Liste */}
          <div className="space-y-3">
            {results.map(entry => (
              <div
                key={entry.id}
                className="bg-[#0a0a1a] border border-cyan-500/20 rounded-lg p-4 hover:border-cyan-500/40 transition-colors"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-cyan-400 font-medium">
                      {entry.category_name || 'Ohne Rubrik'}
                    </span>
                    <span className="text-gray-500">|</span>
                    <span className="text-gray-400">
                      {entry.type === 'email' && '📧 Email'}
                      {entry.type === 'note' && '📝 Notiz'}
                      {entry.type === 'calendar' && '📅 Termin'}
                      {entry.type === 'todo' && '✅ To-Do'}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(entry.created_at).toLocaleDateString('de-DE', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                
                {/* Preview */}
                <p className="text-gray-300 text-sm line-clamp-2">
                  {entry.cleaned_text || entry.original_text}
                </p>
                
                {/* Details-Button */}
                <button
                  onClick={() => setSelectedEntry(entry)}
                  className="mt-3 flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  Details anzeigen
                </button>
              </div>
            ))}
          </div>
          
          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={() => handleSearch(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="flex items-center gap-2 px-4 py-2 bg-[#0a0a1a] border border-cyan-500/30 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:border-cyan-500/50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Zurück
              </button>
              
              <span className="text-gray-400">
                Seite {pagination.page} von {pagination.totalPages}
              </span>
              
              <button
                onClick={() => handleSearch(pagination.page + 1)}
                disabled={!pagination.hasMore}
                className="flex items-center gap-2 px-4 py-2 bg-[#0a0a1a] border border-cyan-500/30 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:border-cyan-500/50 transition-colors"
              >
                Weiter
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
        
        {/* Detail-Modal */}
        {selectedEntry && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4">
            <div className="bg-[#1a1a2e] rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col border border-cyan-500/30">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-cyan-500/20">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {selectedEntry.category_name}
                  </h3>
                  <p className="text-sm text-gray-400">
                    {new Date(selectedEntry.created_at).toLocaleDateString('de-DE', {
                      weekday: 'long',
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedEntry(null)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              
              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Original */}
                <div>
                  <h4 className="text-sm font-medium text-cyan-400 mb-2">
                    🎤 Original-Transkription
                  </h4>
                  <div className="bg-[#0a0a1a] rounded-lg p-3 text-gray-300 text-sm whitespace-pre-wrap">
                    {selectedEntry.original_text}
                  </div>
                </div>
                
                {/* Cleaned */}
                {selectedEntry.cleaned_text && (
                  <div>
                    <h4 className="text-sm font-medium text-emerald-400 mb-2">
                      ✨ Bereinigter Text
                    </h4>
                    <div className="bg-[#0a0a1a] rounded-lg p-3 text-gray-300 text-sm whitespace-pre-wrap">
                      {selectedEntry.cleaned_text}
                    </div>
                  </div>
                )}
                
                {/* Formatted */}
                {selectedEntry.formatted_text && (
                  <div>
                    <h4 className="text-sm font-medium text-purple-400 mb-2">
                      📝 Formatierter Text
                    </h4>
                    <div className="bg-[#0a0a1a] rounded-lg p-3 text-gray-300 text-sm whitespace-pre-wrap">
                      {selectedEntry.formatted_text}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
