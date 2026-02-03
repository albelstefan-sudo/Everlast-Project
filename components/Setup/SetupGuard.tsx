"use client";

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, AlertTriangle, ArrowRight, Settings } from 'lucide-react';
import { SettingsModal } from '@/components/Settings';

interface KeyStatus {
    openai: boolean;
    anthropic: boolean;
    google: boolean;
}

export default function SetupGuard() {
    const [showSetup, setShowSetup] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        checkApiKeys();
    }, []);

    const checkApiKeys = async () => {
        setChecking(true);
        try {
            const response = await fetch('/api/settings/keys');
            if (response.ok) {
                const data = await response.json();
                setKeyStatus(data.status);
                
                // Wenn OpenAI ODER Anthropic fehlt, Setup anzeigen
                if (!data.status.openai || !data.status.anthropic) {
                    setShowSetup(true);
                }
            }
        } catch (error) {
            console.error('Failed to check API keys:', error);
        }
        setChecking(false);
    };

    const handleOpenSettings = () => {
        setShowSetup(false);
        setShowSettings(true);
    };

    const handleSettingsClose = () => {
        setShowSettings(false);
        // Nach Schließen der Settings nochmal prüfen
        checkApiKeys();
    };

    const handleSkip = () => {
        setShowSetup(false);
    };

    if (checking) return null;

    return (
        <>
            {/* Setup Dialog */}
            <AnimatePresence>
                {showSetup && (
                    <div className="fixed inset-0 flex items-center justify-center z-[200]">
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/80 backdrop-blur-md"
                        />

                        {/* Modal */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative bg-gradient-to-br from-[#0d0d15] to-[#0a0a0f] border border-cyan-500/30 rounded-2xl shadow-2xl w-[480px] overflow-hidden"
                        >
                            {/* Glow Effect */}
                            <div className="absolute -top-20 -left-20 w-40 h-40 bg-cyan-500/20 rounded-full blur-3xl" />
                            <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl" />

                            {/* Content */}
                            <div className="relative p-6 space-y-5">
                                {/* Header */}
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center border border-cyan-500/30">
                                        <Key className="w-7 h-7 text-cyan-400" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white">Willkommen bei B.U.D.D.Y.!</h2>
                                        <p className="text-sm text-white/50">Kurze Einrichtung benötigt</p>
                                    </div>
                                </div>

                                {/* Warning */}
                                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
                                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                                    <div className="text-sm">
                                        <p className="font-medium text-amber-300 mb-1">API Keys fehlen</p>
                                        <p className="text-amber-200/70">
                                            Um B.U.D.D.Y. nutzen zu können, benötigst du API Keys von OpenAI und Anthropic.
                                        </p>
                                    </div>
                                </div>

                                {/* Status */}
                                <div className="space-y-2">
                                    <p className="text-xs text-white/40 uppercase tracking-wider">Status:</p>
                                    <div className="flex items-center gap-3">
                                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${
                                            keyStatus?.openai 
                                                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                                                : 'bg-red-500/10 border-red-500/30 text-red-400'
                                        }`}>
                                            <span className={`w-2 h-2 rounded-full ${keyStatus?.openai ? 'bg-green-400' : 'bg-red-400'}`} />
                                            <span className="text-xs font-medium">OpenAI</span>
                                        </div>
                                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${
                                            keyStatus?.anthropic 
                                                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                                                : 'bg-red-500/10 border-red-500/30 text-red-400'
                                        }`}>
                                            <span className={`w-2 h-2 rounded-full ${keyStatus?.anthropic ? 'bg-green-400' : 'bg-red-400'}`} />
                                            <span className="text-xs font-medium">Anthropic</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="bg-white/5 rounded-xl p-4 space-y-2">
                                    <p className="text-sm text-white/70">
                                        <strong className="text-cyan-300">OpenAI</strong> wird für Sprach-Transkription (Whisper) und Vektor-Embeddings benötigt.
                                    </p>
                                    <p className="text-sm text-white/70">
                                        <strong className="text-cyan-300">Anthropic</strong> wird für Text-Enrichment und Formatierung benötigt.
                                    </p>
                                </div>

                                {/* Buttons */}
                                <div className="flex items-center gap-3 pt-2">
                                    <button
                                        onClick={handleSkip}
                                        className="flex-1 px-4 py-2.5 rounded-xl text-white/50 hover:text-white/80 hover:bg-white/5 transition-colors text-sm"
                                    >
                                        Später
                                    </button>
                                    <button
                                        onClick={handleOpenSettings}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium text-sm hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/25"
                                    >
                                        <Settings size={16} />
                                        Einstellungen öffnen
                                        <ArrowRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Settings Modal */}
            <SettingsModal isOpen={showSettings} onClose={handleSettingsClose} />
        </>
    );
}
