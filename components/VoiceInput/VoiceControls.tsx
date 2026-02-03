"use client";
import { useEffect, useCallback, useRef } from 'react';
import { Mic, Square } from 'lucide-react';
import { useStore } from '@/lib/store';
import { services } from '@/lib/services';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// TypeScript declaration for Electron API
declare global {
    interface Window {
        electron?: {
            minimize: () => void;
            maximize: () => void;
            close: () => void;
            onToggleRecording: (callback: () => void) => void;
            removeToggleRecordingListener: () => void;
        };
    }
}

export default function VoiceControls() {
    const {
        isListening,
        isProcessing,
        setListening,
        setProcessing,
        setOriginalText,
        setCleanedText,
        setFormattedText,
        activeTab,
        context,
        clearTexts,
        selectedCategoryId,
        hotkeyTrigger
    } = useStore();

    // Use ref to always have access to latest toggleRecording
    const toggleRecordingRef = useRef<() => void>(() => {});
    const lastHotkeyTrigger = useRef(hotkeyTrigger);

    const toggleRecording = useCallback(async () => {
        console.log('🎤 toggleRecording called! isListening:', isListening);
        try {
            if (isListening) {
                // --- STOP & PROCESS ---
                setListening(false);
                setProcessing(true);

                const rawText = await services.stopRecording();

                if (!rawText) {
                    setProcessing(false);
                    return;
                }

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
                // --- START RECORDING ---
                console.log('🎤 Starting recording...');
                setListening(true);
                clearTexts();
                await services.startRecording();
            }
        } catch (error) {
            console.error("Voice Control Error:", error);
            setProcessing(false);
            setListening(false);
        }
    }, [isListening, activeTab, context, selectedCategoryId, setListening, setProcessing, setOriginalText, setCleanedText, setFormattedText, clearTexts]);

    // Keep ref updated
    useEffect(() => {
        toggleRecordingRef.current = toggleRecording;
    }, [toggleRecording]);

    // React to hotkey trigger from store
    useEffect(() => {
        // Skip initial render
        if (lastHotkeyTrigger.current !== hotkeyTrigger && hotkeyTrigger > 0) {
            console.log('🎤 VoiceControls: Hotkey trigger detected!', hotkeyTrigger);
            toggleRecordingRef.current();
        }
        lastHotkeyTrigger.current = hotkeyTrigger;
    }, [hotkeyTrigger]);

    return (
        <div className="w-full flex flex-col items-center gap-6 mb-8">

            {/* Main Record Button */}
            <div className="relative group cursor-pointer" onClick={toggleRecording}>
                {/* Animated Pulse Ring */}
                {isListening && (
                    <motion.div
                        animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        className="absolute inset-0 rounded-full bg-red-500/30"
                    />
                )}

                <div className={cn(
                    "w-32 h-20 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all duration-300 shadow-xl",
                    isListening
                        ? "bg-red-500/20 border-red-500 text-red-500 box-shadow-[0_0_30px_red]"
                        : isProcessing
                            ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-400 animate-pulse"
                            : "bg-accent/10 border-accent/30 text-accent group-hover:bg-accent/20 group-hover:border-accent box-glow"
                )}>
                    {isListening ? (
                        <Square fill="currentColor" size={24} />
                    ) : isProcessing ? (
                        <div className="w-6 h-6 border-2 border-t-yellow-400 border-r-transparent rounded-full animate-spin" />
                    ) : (
                        <Mic size={32} />
                    )}
                </div>
            </div>

            {/* Waveform / Status */}
            <div className="h-12 flex items-center gap-1">
                {isListening ? (
                    // Live Waveform
                    Array.from({ length: 30 }).map((_, i) => (
                        <motion.div
                            key={i}
                            animate={{ height: [10, Math.random() * 40 + 10, 10] }}
                            transition={{ duration: 0.2 + Math.random() * 0.2, repeat: Infinity, repeatType: 'mirror' }}
                            className="w-1 bg-accent/80 rounded-full shadow-[0_0_5px_cyan]"
                        />
                    ))
                ) : isProcessing ? (
                    <span className="text-yellow-400/70 text-xs font-mono tracking-widest animate-pulse">
                        VERARBEITE...
                    </span>
                ) : (
                    <span className="text-white/30 text-xs font-mono tracking-widest">
                        ⌘⇧SPACE ODER KLICKEN
                    </span>
                )}
            </div>

        </div>
    );
}
