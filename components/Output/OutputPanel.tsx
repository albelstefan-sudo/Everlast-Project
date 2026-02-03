"use client";
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Copy, Save, RefreshCw, Mail, Calendar, CheckSquare, Check, PenTool, Sparkles, Mic, Download, Globe, X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import FuturisticButton from '../ui/FuturisticButton';
import ReactMarkdown from 'react-markdown';
import { useState } from 'react';
import { EntryType } from '@/lib/db/types';

export default function OutputPanel() {
    const { 
        activeTab, 
        setActiveTab, 
        selectTypeAndFormat,
        aiResponse, 
        isProcessing, 
        isFormatting,
        isSaving,
        originalText,
        cleanedText,
        needsFormatting,
        currentEntry,
        saveEntry,
        categories,
        selectedCategoryId,
    } = useStore();
    
    const [copiedOriginal, setCopiedOriginal] = useState(false);
    const [copiedFormatted, setCopiedFormatted] = useState(false);
    const [copiedTranslation, setCopiedTranslation] = useState(false);
    const [saved, setSaved] = useState(false);
    
    // 🌐 Translation States
    const [translatedText, setTranslatedText] = useState<string | null>(null);
    const [isTranslating, setIsTranslating] = useState(false);
    const [showTranslation, setShowTranslation] = useState(false);

    const tabs = [
        { id: 'email' as EntryType, icon: Mail, label: 'Email' },
        { id: 'note' as EntryType, icon: PenTool, label: 'Notiz' },
        { id: 'calendar' as EntryType, icon: Calendar, label: 'Termin' },
        { id: 'todo' as EntryType, icon: CheckSquare, label: 'To-Do' },
    ];

    const handleTabClick = (tabId: EntryType) => {
        // Immer formatieren wenn Text da ist
        if (cleanedText) {
            selectTypeAndFormat(tabId);
            // Reset translation when format changes
            setTranslatedText(null);
            setShowTranslation(false);
        } else {
            // Nur Tab vorauswählen
            setActiveTab(tabId);
        }
    };

    const handleCopyOriginal = async () => {
        if (originalText) {
            await navigator.clipboard.writeText(originalText);
            setCopiedOriginal(true);
            setTimeout(() => setCopiedOriginal(false), 2000);
        }
    };

    const handleCopyFormatted = async () => {
        const textToCopy = aiResponse || cleanedText;
        if (textToCopy) {
            await navigator.clipboard.writeText(textToCopy);
            setCopiedFormatted(true);
            setTimeout(() => setCopiedFormatted(false), 2000);
        }
    };

    const handleCopyTranslation = async () => {
        if (translatedText) {
            await navigator.clipboard.writeText(translatedText);
            setCopiedTranslation(true);
            setTimeout(() => setCopiedTranslation(false), 2000);
        }
    };

    // 🌐 Handle Translation
    const handleTranslate = async () => {
        const textToTranslate = aiResponse || cleanedText;
        if (!textToTranslate) return;

        setIsTranslating(true);
        setShowTranslation(true);

        try {
            const response = await fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: textToTranslate }),
            });

            const data = await response.json();
            
            if (response.ok && data.translated) {
                setTranslatedText(data.translated);
            } else if (data.code === 'MISSING_API_KEY') {
                setTranslatedText('⚠️ **API Key fehlt!**\n\nBitte öffne die Einstellungen (⚙️ oben rechts) und gib deinen **Anthropic API Key** ein.');
            } else {
                console.error('Translation failed:', data.error);
                setTranslatedText(`❌ Übersetzung fehlgeschlagen:\n\n${data.error || 'Unbekannter Fehler'}`);
            }
        } catch (error) {
            console.error('Translation error:', error);
            setTranslatedText('❌ Verbindungsfehler. Bitte versuche es erneut.');
        } finally {
            setIsTranslating(false);
        }
    };

    const handleCloseTranslation = () => {
        setShowTranslation(false);
    };

    const handleSave = async () => {
        const entry = await saveEntry();
        if (entry) {
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        }
    };

    // 📅 Als ICS-Datei exportieren
    const handleExportICS = () => {
        const content = aiResponse || cleanedText;
        if (!content) return;

        // Versuche Datum und Zeit zu extrahieren
        const now = new Date();
        let startDate = new Date(now.getTime() + 60 * 60 * 1000); // Default: in 1 Stunde
        let endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 Stunde Dauer
        let title = 'B.U.D.D.Y. Termin';
        let description = content;

        // Versuche Titel zu extrahieren
        const titleMatch = content.match(/\*?\*?(?:Titel|Termin|Betreff):?\*?\*?\s*(.+)/i);
        if (titleMatch) {
            title = titleMatch[1].trim().replace(/\*\*/g, '');
        }

        // Versuche Datum zu finden (Format: DD.MM.YYYY oder YYYY-MM-DD)
        const dateMatch = content.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/);
        if (dateMatch) {
            const day = parseInt(dateMatch[1]);
            const month = parseInt(dateMatch[2]) - 1;
            const year = dateMatch[3].length === 2 ? 2000 + parseInt(dateMatch[3]) : parseInt(dateMatch[3]);
            startDate = new Date(year, month, day, 10, 0); // Default 10:00 Uhr
            endDate = new Date(year, month, day, 11, 0);
        }

        // Versuche Uhrzeit zu finden (Format: HH:MM)
        const timeMatch = content.match(/(\d{1,2}):(\d{2})\s*(?:Uhr)?/i);
        if (timeMatch) {
            startDate.setHours(parseInt(timeMatch[1]), parseInt(timeMatch[2]));
            endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
        }

        // ICS formatieren
        const formatICSDate = (date: Date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//B.U.D.D.Y.//DE',
            'BEGIN:VEVENT',
            `UID:${Date.now()}@buddy.local`,
            `DTSTAMP:${formatICSDate(now)}`,
            `DTSTART:${formatICSDate(startDate)}`,
            `DTEND:${formatICSDate(endDate)}`,
            `SUMMARY:${title}`,
            `DESCRIPTION:${description.replace(/\n/g, '\\n').replace(/,/g, '\\,')}`,
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');

        // Download auslösen
        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${title.replace(/[^a-zA-Z0-9äöüÄÖÜß]/g, '_')}.ics`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // 📧 In E-Mail-Programm öffnen
    const handleOpenInMail = () => {
        const content = aiResponse || cleanedText;
        if (!content) return;

        // Versuche Betreff zu extrahieren
        let subject = 'B.U.D.D.Y. - Email';
        const subjectMatch = content.match(/\*?\*?(?:Betreff|Subject):?\*?\*?\s*(.+)/i);
        if (subjectMatch) {
            subject = subjectMatch[1].trim().replace(/\*\*/g, '');
        }

        // Markdown-Formatierung für Plain-Text entfernen
        let plainBody = content
            .replace(/\*\*(.+?)\*\*/g, '$1')  // Bold entfernen
            .replace(/\*(.+?)\*/g, '$1')       // Italic entfernen
            .replace(/^#+\s*/gm, '')           // Headers entfernen
            .replace(/^-\s*/gm, '• ')          // Bullet points umwandeln
            .trim();

        // Body kürzen falls zu lang (mailto hat ~2000 Zeichen Limit)
        if (plainBody.length > 1500) {
            plainBody = plainBody.substring(0, 1500) + '\n\n[... Text gekürzt - bitte aus App kopieren]';
        }

        // mailto: Link erstellen und über <a> Element öffnen (zuverlässiger als window.open)
        const mailtoLink = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainBody)}`;
        
        const link = document.createElement('a');
        link.href = mailtoLink;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const selectedCategory = categories.find(c => c.id === selectedCategoryId);
    const categoryColor = selectedCategory?.color || '#00FFFF';
    const hasOriginal = !!originalText;
    const hasFormatted = !!aiResponse;
    const hasCleaned = !!cleanedText;
    const isReadyToSave = hasCleaned && !currentEntry && !isSaving && selectedCategoryId;
    const isLoading = isProcessing || isFormatting;

    // Was zeigen wir im unteren Bereich?
    const bottomContent = aiResponse || cleanedText;
    const bottomLabel = activeTab 
        ? `✨ Als ${tabs.find(t => t.id === activeTab)?.label} formatiert`
        : '✨ Bereinigter Text';

    return (
        <div className="flex-1 flex flex-col mx-4 mb-4 gap-3 overflow-hidden relative z-10">

            {/* --- SPLIT CONTENT AREA --- */}
            <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
                
                {/* OBEN: Original-Text */}
                <div 
                    className="flex-1 min-h-[80px] bg-black/30 backdrop-blur-md rounded-xl border overflow-hidden relative group"
                    style={{ borderColor: `${categoryColor}25` }}
                >
                    {/* Label + Copy Button */}
                    <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-1.5 
                        bg-gradient-to-b from-black/50 to-transparent z-10">
                        <span className="text-[10px] uppercase tracking-wider text-white/30 flex items-center gap-1.5">
                            <Mic size={10} />
                            Original-Transkription
                        </span>
                        {hasOriginal && (
                            <button
                                onClick={handleCopyOriginal}
                                className={cn(
                                    "p-1 rounded transition-all",
                                    copiedOriginal 
                                        ? "text-green-400" 
                                        : "text-white/30 hover:text-white/60 hover:bg-white/5"
                                )}
                                title="Originaltext kopieren"
                            >
                                {copiedOriginal ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                        )}
                    </div>

                    {/* Content */}
                    <div className="h-full pt-7 px-4 pb-3 overflow-y-auto scrollbar-hide">
                        {isProcessing && !hasOriginal ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="flex items-center gap-2 text-white/30 text-sm">
                                    <div className="w-4 h-4 border-2 border-t-cyan-400 border-r-transparent rounded-full animate-spin" />
                                    <span>Transkribiere...</span>
                                </div>
                            </div>
                        ) : hasOriginal ? (
                            <p className="text-sm text-white/50 italic leading-relaxed">
                                "{originalText}"
                            </p>
                        ) : (
                            <div className="flex items-center justify-center h-full text-white/20 text-sm">
                                <span>Hier erscheint deine Spracheingabe...</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* ▼ DREIECKE OBEN - Flow-Indikator */}
                <div className="flex justify-center gap-2 -my-1">
                    {tabs.map((tab) => (
                        <div 
                            key={`arrow-top-${tab.id}`}
                            className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] transition-all"
                            style={{ 
                                borderTopColor: activeTab === tab.id ? categoryColor : `${categoryColor}40`
                            }}
                        />
                    ))}
                </div>

                {/* --- FORMAT TABS --- */}
                <div className="relative">
                    <AnimatePresence>
                        {hasCleaned && !activeTab && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="absolute -top-5 left-0 right-0 flex items-center justify-center gap-2 text-xs text-cyan-400"
                            >
                                <Sparkles size={12} className="animate-pulse" />
                                <span className="text-[10px]">Wähle ein Format</span>
                                <Sparkles size={12} className="animate-pulse" />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="grid grid-cols-4 gap-2">
                        {tabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            const Icon = tab.icon;
                            
                            return (
                                <FuturisticButton
                                    key={tab.id}
                                    variant="primary"
                                    isActive={isActive}
                                    onClick={() => handleTabClick(tab.id)}
                                    icon={Icon}
                                    disabled={isLoading}
                                    className={cn(
                                        "h-10 text-xs transition-all",
                                        !isActive && "opacity-70 hover:opacity-100 bg-surface/30 hover:bg-surface/50 border-white/5",
                                        isLoading && "opacity-50 cursor-not-allowed",
                                        hasCleaned && !activeTab && !isActive && "border-cyan-500/30 hover:border-cyan-400/50"
                                    )}
                                >
                                    {tab.label}
                                </FuturisticButton>
                            )
                        })}
                    </div>
                </div>

                {/* ▼ DREIECKE UNTEN - Flow-Indikator */}
                <div className="flex justify-center gap-2 -my-1">
                    {tabs.map((tab) => (
                        <div 
                            key={`arrow-bottom-${tab.id}`}
                            className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] transition-all"
                            style={{ 
                                borderTopColor: activeTab === tab.id ? categoryColor : `${categoryColor}40`
                            }}
                        />
                    ))}
                </div>

                {/* UNTEN: Bereinigt/Formatiert */}
                <div 
                    className={cn(
                        "min-h-[120px] bg-black/40 backdrop-blur-xl rounded-xl border overflow-hidden relative group transition-all",
                        showTranslation ? "flex-1" : "flex-[1.5]"
                    )}
                    style={{ borderColor: `${categoryColor}30` }}
                >
                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent pointer-events-none" />
                    
                    {/* Label + Copy Button */}
                    <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-1.5 
                        bg-gradient-to-b from-black/60 to-transparent z-10">
                        <span className="text-[10px] uppercase tracking-wider text-cyan-400/60 flex items-center gap-1.5">
                            <Sparkles size={10} />
                            {bottomLabel}
                        </span>
                        {bottomContent && (
                            <button
                                onClick={handleCopyFormatted}
                                className={cn(
                                    "p-1 rounded transition-all",
                                    copiedFormatted 
                                        ? "text-green-400" 
                                        : "text-white/40 hover:text-white/70 hover:bg-white/5"
                                )}
                                title="Formatierten Text kopieren"
                            >
                                {copiedFormatted ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                        )}
                    </div>

                    {/* Content */}
                    <div className="h-full pt-7 px-4 pb-3 overflow-y-auto scrollbar-hide">
                        <AnimatePresence mode="wait">
                            {isFormatting ? (
                                <motion.div
                                    key="formatting"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="flex flex-col items-center justify-center h-full gap-3"
                                >
                                    <div className="w-8 h-8 rounded-full border-2 border-t-cyan-400 border-r-transparent animate-spin" />
                                    <span className="text-xs text-cyan-400/60 animate-pulse">
                                        Formatiere als {tabs.find(t => t.id === activeTab)?.label}...
                                    </span>
                                </motion.div>
                            ) : isProcessing && hasOriginal ? (
                                <motion.div
                                    key="cleaning"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="flex flex-col items-center justify-center h-full gap-3"
                                >
                                    <div className="w-8 h-8 rounded-full border-2 border-t-cyan-400 border-r-transparent animate-spin" />
                                    <span className="text-xs text-cyan-400/60 animate-pulse">
                                        Bereinige Text...
                                    </span>
                                </motion.div>
                            ) : bottomContent ? (
                                <motion.div
                                    key={bottomContent.slice(0, 30)}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="prose prose-invert prose-cyan prose-sm max-w-none
                                        prose-headings:text-cyan-300 prose-headings:font-semibold prose-headings:text-base
                                        prose-strong:text-cyan-200
                                        prose-p:text-cyan-50/90 prose-p:text-sm prose-p:leading-relaxed
                                        prose-li:text-cyan-50/80 prose-li:text-sm
                                        prose-hr:border-cyan-500/30"
                                >
                                    <ReactMarkdown>{bottomContent}</ReactMarkdown>
                                </motion.div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-white/20 text-sm gap-2">
                                    <div className="w-12 h-0.5 bg-white/10 rounded-full" />
                                    <span>Bereinigter Text erscheint hier...</span>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* 🌐 TRANSLATE BUTTON (between formatted text and translation) */}
                {bottomContent && !showTranslation && (
                    <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-center"
                    >
                        <button
                            onClick={handleTranslate}
                            disabled={isTranslating}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 rounded-full",
                                "bg-gradient-to-r from-blue-500/10 to-purple-500/10",
                                "border border-blue-400/30 hover:border-blue-400/50",
                                "text-blue-300 text-xs font-medium",
                                "transition-all hover:bg-blue-500/20 hover:shadow-lg hover:shadow-blue-500/10",
                                isTranslating && "opacity-50 cursor-not-allowed"
                            )}
                        >
                            <Globe size={14} className={isTranslating ? "animate-spin" : ""} />
                            {isTranslating ? "Translating..." : "Translate to English"}
                        </button>
                    </motion.div>
                )}

                {/* 🇬🇧 UNTEN: English Translation (nur wenn showTranslation) */}
                <AnimatePresence>
                    {showTranslation && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="flex-1 min-h-[100px] bg-black/40 backdrop-blur-xl rounded-xl border border-blue-500/20 overflow-hidden relative"
                        >
                            {/* Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 pointer-events-none" />
                            
                            {/* Label + Actions */}
                            <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-1.5 
                                bg-gradient-to-b from-black/60 to-transparent z-10">
                                <span className="text-[10px] uppercase tracking-wider text-blue-400/60 flex items-center gap-1.5">
                                    <Globe size={10} />
                                    🇬🇧 English Translation
                                </span>
                                <div className="flex items-center gap-1">
                                    {translatedText && !isTranslating && (
                                        <button
                                            onClick={handleCopyTranslation}
                                            className={cn(
                                                "p-1 rounded transition-all",
                                                copiedTranslation 
                                                    ? "text-green-400" 
                                                    : "text-white/40 hover:text-white/70 hover:bg-white/5"
                                            )}
                                            title="Translation kopieren"
                                        >
                                            {copiedTranslation ? <Check size={12} /> : <Copy size={12} />}
                                        </button>
                                    )}
                                    <button
                                        onClick={handleCloseTranslation}
                                        className="p-1 rounded text-white/40 hover:text-white/70 hover:bg-white/5 transition-all"
                                        title="Übersetzung ausblenden"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="h-full pt-7 px-4 pb-3 overflow-y-auto scrollbar-hide">
                                {isTranslating ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-3">
                                        <div className="w-8 h-8 rounded-full border-2 border-t-blue-400 border-r-transparent animate-spin" />
                                        <span className="text-xs text-blue-400/60 animate-pulse">
                                            Translating to English...
                                        </span>
                                    </div>
                                ) : translatedText ? (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="prose prose-invert prose-blue prose-sm max-w-none
                                            prose-headings:text-blue-300 prose-headings:font-semibold prose-headings:text-base
                                            prose-strong:text-blue-200
                                            prose-p:text-blue-50/90 prose-p:text-sm prose-p:leading-relaxed
                                            prose-li:text-blue-50/80 prose-li:text-sm
                                            prose-hr:border-blue-500/30"
                                    >
                                        <ReactMarkdown>{translatedText}</ReactMarkdown>
                                    </motion.div>
                                ) : null}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* --- BOTTOM ROW: Status + Actions --- */}
            <div className="flex justify-between items-center gap-3 px-1">
                {/* Left: Status */}
                <div className="text-xs text-white/30 flex-1">
                    {currentEntry ? (
                        <span className="flex items-center gap-1.5 text-green-400/70">
                            <Check size={12} /> Gespeichert in {selectedCategory?.icon} {selectedCategory?.name}
                        </span>
                    ) : selectedCategory ? (
                        <span className="flex items-center gap-1.5">
                            <span>Kategorie:</span>
                            <span className="text-white/50">{selectedCategory.icon} {selectedCategory.name}</span>
                        </span>
                    ) : null}
                </div>
                
                {/* Middle: Extra Actions based on Tab */}
                <div className="flex items-center gap-2">
                    
                    {/* Email: In Mail öffnen */}
                    {activeTab === 'email' && bottomContent && (
                        <FuturisticButton
                            variant="secondary"
                            icon={ExternalLink}
                            onClick={handleOpenInMail}
                            className="bg-blue-500/10 border-blue-500/30 text-blue-300 hover:bg-blue-500/20 text-xs px-3"
                        >
                            In Mail öffnen
                        </FuturisticButton>
                    )}
                    
                    {/* Kalender: Als ICS exportieren */}
                    {activeTab === 'calendar' && bottomContent && (
                        <FuturisticButton
                            variant="secondary"
                            icon={Download}
                            onClick={handleExportICS}
                            className="bg-purple-500/10 border-purple-500/30 text-purple-300 hover:bg-purple-500/20 text-xs px-3"
                        >
                            Als .ics
                        </FuturisticButton>
                    )}
                </div>
                
                {/* Right: Save Button */}
                <FuturisticButton 
                    variant="secondary" 
                    icon={saved ? Check : (isSaving ? RefreshCw : Save)}
                    onClick={handleSave}
                    disabled={!isReadyToSave}
                    className={cn(
                        "bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20",
                        saved && "bg-green-500/10 border-green-500/30 text-green-300",
                        isSaving && "animate-pulse",
                        !isReadyToSave && "opacity-30 cursor-not-allowed"
                    )}
                >
                    {saved ? "Gespeichert!" : (isSaving ? "Speichere..." : "Speichern")}
                </FuturisticButton>
            </div>
        </div>
    );
}
