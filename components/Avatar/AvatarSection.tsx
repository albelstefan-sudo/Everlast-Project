"use client";
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mic, Square } from 'lucide-react';
import { useStore } from '@/lib/store';
import { services } from '@/lib/services';
import ExpressiveFace from './ExpressiveFace';
import { cn } from '@/lib/utils';

export default function AvatarSection() {
    const {
        isListening,
        isProcessing,
        aiResponse,
        buddyEmotion,
        setBuddyEmotion,
        getSelectedCategory,
        setListening,
        setProcessing,
        setOriginalText,
        setCleanedText,
        setFormattedText,
        activeTab,
        context,
        clearTexts,
        selectedCategoryId
    } = useStore();

    const selectedCategory = getSelectedCategory();
    const glowColor = selectedCategory?.color || '#00FFFF';

    // Happy emotion when response arrives
    useEffect(() => {
        if (!isProcessing && aiResponse && buddyEmotion === 'idle') {
            setBuddyEmotion('happy');
            const timer = setTimeout(() => setBuddyEmotion('idle'), 2000);
            return () => clearTimeout(timer);
        }
    }, [aiResponse]);

    // Recording toggle
    const toggleRecording = async () => {
        try {
            if (isListening) {
                setListening(false);
                setProcessing(true);
                const rawText = await services.stopRecording();
                if (!rawText) { setProcessing(false); return; }
                setOriginalText(rawText);

                if (activeTab !== null) {
                    const result = await services.enrichWithAI(rawText, activeTab, context);
                    setCleanedText(result.content);
                    setFormattedText(result.content);
                    useStore.setState({ aiResponse: result.content });
                } else {
                    const cleanedText = await services.cleanText(rawText, selectedCategoryId || undefined);
                    setCleanedText(cleanedText);
                    useStore.setState({ aiResponse: cleanedText, needsFormatting: false });
                }
                setProcessing(false);
            } else {
                setListening(true);
                clearTexts();
                await services.startRecording();
            }
        } catch (error) {
            console.error("Voice Control Error:", error);
            setProcessing(false);
            setListening(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center gap-2 w-full px-8 py-2">
            
            {/* ===== ROW 1: Nur Avatar zentriert ===== */}
            <motion.div 
                className="relative flex items-center justify-center"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
            >
                {/* Glow */}
                <motion.div
                    className="absolute w-28 h-28 rounded-full blur-2xl"
                    style={{ backgroundColor: `${glowColor}15` }}
                    animate={{
                        scale: isListening ? [1, 1.2, 1] : isProcessing ? [1, 1.1, 1] : 1,
                        opacity: isListening ? 0.5 : isProcessing ? 0.3 : 0.2,
                    }}
                    transition={{ duration: isListening ? 0.4 : 1.5, repeat: isListening || isProcessing ? Infinity : 0 }}
                />
                
                {/* Face Container */}
                <div className="relative w-24 h-24 flex items-center justify-center z-10">
                    <div className="scale-[0.5] origin-center">
                        <ExpressiveFace />
                    </div>
                </div>
            </motion.div>

            {/* ===== CATEGORY COLOR LINE ===== */}
            <motion.div 
                className="w-32 h-[5px] rounded-full"
                style={{ 
                    backgroundColor: glowColor,
                    boxShadow: `0 0 15px ${glowColor}60`
                }}
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
            />

            {/* ===== ROW 2: Großer ovaler Record Button ===== */}
            <motion.div
                className="flex flex-col items-center gap-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
            >
                {/* Großer ovaler Button */}
                <div className="relative cursor-pointer group" onClick={toggleRecording}>
                    {/* Pulse Ring when listening */}
                    {isListening && (
                        <motion.div
                            className="absolute inset-0 rounded-full bg-red-500/20"
                            animate={{ scale: [1, 1.4], opacity: [0.6, 0] }}
                            transition={{ duration: 1, repeat: Infinity }}
                        />
                    )}
                    
                    <div className={cn(
                        "w-44 h-14 rounded-full flex items-center justify-center gap-3 border-2 transition-all duration-300",
                        isListening
                            ? "bg-red-500/20 border-red-500 text-red-400"
                            : isProcessing
                                ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-400"
                                : "bg-white/5 border-white/15 text-white/50 hover:border-opacity-100 hover:text-white/80 hover:bg-white/10"
                    )}
                    style={!isListening && !isProcessing ? { 
                        borderColor: `${glowColor}40`,
                        boxShadow: `0 0 20px ${glowColor}10`
                    } : isListening ? {
                        boxShadow: '0 0 30px rgba(239, 68, 68, 0.3)'
                    } : {}}
                    >
                        {isListening ? (
                            <>
                                <Square fill="currentColor" size={18} />
                                <span className="text-sm font-medium tracking-wide">STOPPEN</span>
                            </>
                        ) : isProcessing ? (
                            <>
                                <div className="w-5 h-5 border-2 border-t-yellow-400 border-r-transparent rounded-full animate-spin" />
                                <span className="text-sm font-medium tracking-wide">VERARBEITE...</span>
                            </>
                        ) : (
                            <>
                                <Mic size={22} />
                                <span className="text-sm font-medium tracking-wide">AUFNEHMEN</span>
                            </>
                        )}
                    </div>
                </div>

                {/* Mini Waveform unter Button */}
                <div className="h-5 flex items-center justify-center">
                    {isListening ? (
                        <div className="flex items-center gap-0.5">
                            {Array.from({ length: 20 }).map((_, i) => (
                                <motion.div
                                    key={i}
                                    animate={{ height: [3, Math.random() * 14 + 3, 3] }}
                                    transition={{ duration: 0.12 + Math.random() * 0.08, repeat: Infinity }}
                                    className="w-0.5 bg-red-400/70 rounded-full"
                                />
                            ))}
                        </div>
                    ) : (
                        <span className="text-[10px] font-mono text-white/25 tracking-widest">
                            {isProcessing ? '' : 'DRÜCKEN ZUM SPRECHEN'}
                        </span>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
