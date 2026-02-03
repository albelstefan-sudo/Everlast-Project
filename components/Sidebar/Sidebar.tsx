"use client";
import { useStore } from '@/lib/store';
import { useState, useEffect } from 'react';
import { Plus, Trash2, X, AlertTriangle, FolderOpen, Info, Search, Archive, RotateCcw, Sliders, Thermometer } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { SearchModal } from '../Search';
import { Category, TonalityPreset, TONALITY_DESCRIPTIONS } from '@/lib/db/types';

// Emoji-Picker für neue Rubriken
const EMOJI_OPTIONS = ['📁', '💼', '🏠', '💪', '📚', '🎯', '💡', '🎨', '🎮', '🛒', '✈️', '💰', '❤️', '🔧', '📱', '🎵', '🍔', '🐕', '🌱', '⚽', '📔', '🗓️', '✍️', '🧘', '🎬'];

// Farben für Rubriken
const COLOR_OPTIONS = ['#6B7280', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#EF4444', '#06B6D4'];

export default function Sidebar() {
    const { 
        categories,
        selectedCategoryId, 
        setSelectedCategoryId,
        addCategory,
        deleteCategory,
        fetchCategories,
    } = useStore();

    // Rubriken beim ersten Laden holen
    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    // States für neue Rubrik (erweitert!)
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const [newIcon, setNewIcon] = useState('📁');
    const [newColor, setNewColor] = useState('#6B7280');
    const [newTonality, setNewTonality] = useState<TonalityPreset>('casual');
    const [newTonalityCustom, setNewTonalityCustom] = useState('');
    const [newTemperature, setNewTemperature] = useState(0.5);
    
    // Löschen
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    
    // Such-Modal
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    
    // Archiv
    const [archivedCategories, setArchivedCategories] = useState<Category[]>([]);
    const [showArchive, setShowArchive] = useState(false);
    const [isLoadingArchive, setIsLoadingArchive] = useState(false);
    
    // Archivierte Rubriken laden
    const loadArchivedCategories = async () => {
        setIsLoadingArchive(true);
        try {
            const response = await fetch('/api/categories?includeArchived=true');
            const data = await response.json();
            const archived = data.categories?.filter((c: Category) => c.archived) || [];
            setArchivedCategories(archived);
        } catch (error) {
            console.error('Fehler beim Laden archivierter Rubriken:', error);
        }
        setIsLoadingArchive(false);
    };
    
    useEffect(() => {
        if (showArchive) {
            loadArchivedCategories();
        }
    }, [showArchive]);

    const handleAddCategory = async () => {
        if (!newName.trim()) return;
        
        const newCat = await addCategory({
            name: newName.trim(),
            icon: newIcon,
            color: newColor,
            tonality: newTonality,
            tonality_custom: newTonalityCustom,
            temperature: newTemperature,
        });
        
        if (newCat) {
            setSelectedCategoryId(newCat.id);
        }
        
        // Reset
        setNewName('');
        setNewIcon('📁');
        setNewColor('#6B7280');
        setNewTonality('casual');
        setNewTonalityCustom('');
        setNewTemperature(0.5);
        setIsAdding(false);
    };

    const handleDeleteCategory = async (id: string) => {
        setIsDeleting(true);
        await deleteCategory(id);
        setDeleteConfirm(null);
        setIsDeleting(false);
        
        if (selectedCategoryId === id && categories.length > 1) {
            const remaining = categories.filter(c => c.id !== id);
            setSelectedCategoryId(remaining[0]?.id || null);
        }
    };
    
    const handleRestoreCategory = async (id: string) => {
        try {
            const response = await fetch(`/api/categories/${id}/restore`, {
                method: 'POST',
            });
            if (response.ok) {
                await fetchCategories();
                await loadArchivedCategories();
            }
        } catch (error) {
            console.error('Fehler beim Wiederherstellen:', error);
        }
    };

    return (
        <>
            {/* Search Modal */}
            <SearchModal 
                isOpen={isSearchOpen} 
                onClose={() => setIsSearchOpen(false)} 
            />
            
            <aside className="w-72 bg-black/40 border-r border-cyan-500/20 flex flex-col h-full">
                {/* Header */}
                <div className="p-4 border-b border-cyan-500/20">
                    <h2 className="text-cyan-400 font-semibold flex items-center gap-2">
                        <FolderOpen className="w-4 h-4" />
                        Rubriken
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                        Organisiere deine Einträge
                    </p>
                </div>

                {/* Rubriken Liste - direkt unter der Überschrift */}
                <div className="flex-1 overflow-y-auto p-2">
                    <AnimatePresence>
                        {categories.map((category) => (
                            <motion.div
                                key={category.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="relative group"
                            >
                                {/* Löschen-Bestätigung */}
                                {deleteConfirm === category.id && (
                                    <div className="absolute inset-0 bg-red-900/90 rounded-lg z-10 flex items-center justify-center gap-2 px-2">
                                        <AlertTriangle className="w-4 h-4 text-red-400" />
                                        <span className="text-xs text-red-200">Archivieren?</span>
                                        <button
                                            onClick={() => handleDeleteCategory(category.id)}
                                            disabled={isDeleting}
                                            className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white text-xs rounded"
                                        >
                                            {isDeleting ? '...' : 'Ja'}
                                        </button>
                                        <button
                                            onClick={() => setDeleteConfirm(null)}
                                            className="px-2 py-1 bg-gray-600 hover:bg-gray-500 text-white text-xs rounded"
                                        >
                                            Nein
                                        </button>
                                    </div>
                                )}
                                
                                <button
                                    onClick={() => setSelectedCategoryId(category.id)}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all mb-1",
                                        selectedCategoryId === category.id
                                            ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                                            : "text-gray-400 hover:text-white hover:bg-white/5"
                                    )}
                                >
                                    <span 
                                        className="text-xl"
                                        style={{ filter: selectedCategoryId === category.id ? 'none' : 'grayscale(50%)' }}
                                    >
                                        {category.icon}
                                    </span>
                                    <div className="flex-1 text-left">
                                        <div className="text-sm font-medium">{category.name}</div>
                                        {/* Tonalität anzeigen */}
                                        <div className="text-xs text-gray-500 flex items-center gap-1">
                                            <Sliders className="w-3 h-3" />
                                            {TONALITY_DESCRIPTIONS[category.tonality]?.label || 'Locker'}
                                        </div>
                                    </div>
                                    
                                    {/* Farbindikator */}
                                    <div 
                                        className="w-2 h-2 rounded-full"
                                        style={{ backgroundColor: category.color }}
                                    />
                                    
                                    {/* Löschen Button */}
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDeleteConfirm(category.id);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition-opacity"
                                    >
                                        <Trash2 className="w-3 h-3 text-red-400" />
                                    </button>
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {/* Archivierte Rubriken */}
                    {showArchive && (
                        <div className="mt-4 pt-4 border-t border-amber-500/20">
                            <h3 className="text-xs text-amber-400 font-semibold mb-2 flex items-center gap-2 px-2">
                                <Archive className="w-3 h-3" />
                                Archiviert ({archivedCategories.length})
                            </h3>
                            {isLoadingArchive ? (
                                <div className="text-center text-gray-500 text-xs py-2">Lädt...</div>
                            ) : archivedCategories.length === 0 ? (
                                <div className="text-center text-gray-500 text-xs py-2">Keine archivierten Rubriken</div>
                            ) : (
                                archivedCategories.map((category) => (
                                    <div
                                        key={category.id}
                                        className="flex items-center gap-2 px-3 py-2 text-gray-500 rounded-lg mb-1"
                                    >
                                        <span className="text-lg opacity-50">{category.icon}</span>
                                        <span className="flex-1 text-sm">{category.name}</span>
                                        <button
                                            onClick={() => handleRestoreCategory(category.id)}
                                            className="p-1 hover:bg-green-500/20 rounded text-green-400"
                                            title="Wiederherstellen"
                                        >
                                            <RotateCcw className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
                
                {/* Neue Rubrik Form - direkt unter den Rubriken */}
                <div className="p-3 border-t border-cyan-500/20">
                    <AnimatePresence mode="wait">
                        {isAdding ? (
                            <motion.div
                                key="form"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="space-y-3"
                            >
                                {/* Name + Icon */}
                                <div className="flex gap-2">
                                    <div className="relative">
                                        <select
                                            value={newIcon}
                                            onChange={(e) => setNewIcon(e.target.value)}
                                            className="appearance-none w-12 h-10 bg-black/50 border border-cyan-500/30 rounded-lg text-center text-xl cursor-pointer hover:border-cyan-400/50 focus:border-cyan-400 focus:outline-none"
                                        >
                                            {EMOJI_OPTIONS.map((emoji) => (
                                                <option key={emoji} value={emoji}>{emoji}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <input
                                        type="text"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        placeholder="Name der Rubrik"
                                        className="flex-1 bg-black/50 border border-cyan-500/30 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-cyan-400 focus:outline-none"
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && newName.trim()) handleAddCategory();
                                            if (e.key === 'Escape') setIsAdding(false);
                                        }}
                                    />
                                </div>
                                
                                {/* Farbe */}
                                <div>
                                    <label className="text-xs text-gray-400 mb-1 block">Farbe</label>
                                    <div className="flex gap-1">
                                        {COLOR_OPTIONS.map((color) => (
                                            <button
                                                key={color}
                                                onClick={() => setNewColor(color)}
                                                className={cn(
                                                    "w-6 h-6 rounded-full transition-transform",
                                                    newColor === color && "ring-2 ring-white ring-offset-2 ring-offset-black scale-110"
                                                )}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                </div>
                                
                                {/* Tonalität */}
                                <div>
                                    <label className="text-xs text-gray-400 mb-1 flex items-center gap-1">
                                        <Sliders className="w-3 h-3" />
                                        Tonalität
                                    </label>
                                    <select
                                        value={newTonality}
                                        onChange={(e) => setNewTonality(e.target.value as TonalityPreset)}
                                        className="w-full bg-black/50 border border-cyan-500/30 rounded-lg px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                                    >
                                        {(Object.keys(TONALITY_DESCRIPTIONS) as TonalityPreset[]).map((key) => (
                                            <option key={key} value={key}>
                                                {TONALITY_DESCRIPTIONS[key].label} – {TONALITY_DESCRIPTIONS[key].description}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                
                                {/* Custom Tonalität */}
                                {newTonality === 'custom' && (
                                    <div>
                                        <label className="text-xs text-gray-400 mb-1 block">
                                            Eigene Beschreibung
                                        </label>
                                        <textarea
                                            value={newTonalityCustom}
                                            onChange={(e) => setNewTonalityCustom(e.target.value)}
                                            placeholder="Beschreibe wie der Text formatiert werden soll..."
                                            className="w-full bg-black/50 border border-cyan-500/30 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-cyan-400 focus:outline-none resize-none h-20"
                                        />
                                    </div>
                                )}
                                
                                {/* Temperatur */}
                                <div>
                                    <label className="text-xs text-gray-400 mb-1 flex items-center justify-between">
                                        <span className="flex items-center gap-1">
                                            <Thermometer className="w-3 h-3" />
                                            Kreativität
                                        </span>
                                        <span className="text-cyan-400">{Math.round(newTemperature * 100)}%</span>
                                    </label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.1"
                                        value={newTemperature}
                                        onChange={(e) => setNewTemperature(parseFloat(e.target.value))}
                                        className="w-full accent-cyan-400"
                                    />
                                    <div className="flex justify-between text-xs text-gray-500">
                                        <span>Exakt</span>
                                        <span>Kreativ</span>
                                    </div>
                                </div>
                                
                                {/* Buttons */}
                                <div className="flex gap-2 pt-2">
                                    <button
                                        onClick={() => setIsAdding(false)}
                                        className="flex-1 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg transition-colors"
                                    >
                                        Abbrechen
                                    </button>
                                    <button
                                        onClick={handleAddCategory}
                                        disabled={!newName.trim()}
                                        className={cn(
                                            "flex-1 px-3 py-2 text-sm rounded-lg transition-colors",
                                            newName.trim()
                                                ? "bg-cyan-600 hover:bg-cyan-500 text-white"
                                                : "bg-gray-700 text-gray-500 cursor-not-allowed"
                                        )}
                                    >
                                        Erstellen
                                    </button>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.button
                                key="button"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsAdding(true)}
                                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-lg transition-colors border border-dashed border-cyan-500/30"
                            >
                                <Plus className="w-4 h-4" />
                                Neue Rubrik
                            </motion.button>
                        )}
                    </AnimatePresence>
                </div>
                
                {/* Actions - Suche & Archiv */}
                <div className="p-3 space-y-2 border-t border-cyan-500/20">
                    {/* Such-Button */}
                    <button
                        onClick={() => setIsSearchOpen(true)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-colors"
                    >
                        <Search className="w-4 h-4" />
                        Einträge durchsuchen...
                    </button>
                    
                    {/* Archiv anzeigen */}
                    <button
                        onClick={() => setShowArchive(!showArchive)}
                        className={cn(
                            "w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors",
                            showArchive 
                                ? "text-amber-400 bg-amber-500/10" 
                                : "text-gray-400 hover:text-amber-400 hover:bg-amber-500/10"
                        )}
                    >
                        <Archive className="w-4 h-4" />
                        {showArchive ? 'Archiv ausblenden' : 'Archiv anzeigen'}
                    </button>
                </div>
                
                {/* Info */}
                <div className="p-3 text-xs text-gray-500 flex items-start gap-2">
                    <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>Jede Rubrik hat eine eigene Tonalität für die KI-Verarbeitung</span>
                </div>
            </aside>
        </>
    );
}
