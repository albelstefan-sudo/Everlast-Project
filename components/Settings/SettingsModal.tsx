"use client";

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Key, Eye, EyeOff, Save, Trash2, CheckCircle, XCircle, AlertTriangle, Loader2, ChevronDown, Cpu } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModelOption {
    id: string;
    name: string;
    description: string;
    tier: 'budget' | 'standard' | 'premium';
}

interface ApiKeyConfig {
    key: string;
    name: string;
    envVar: string;
    modelEnvVar: string;
    required: boolean;
    description: string;
    models: ModelOption[];
    defaultModel: string;
}

const API_KEYS: ApiKeyConfig[] = [
    {
        key: 'openai',
        name: 'OpenAI',
        envVar: 'OPENAI_API_KEY',
        modelEnvVar: 'OPENAI_MODEL',
        required: true,
        description: 'Für Whisper (Speech-to-Text) & Embeddings',
        models: [
            { id: 'whisper-1', name: 'Whisper', description: 'Standard für Transkription', tier: 'standard' },
        ],
        defaultModel: 'whisper-1'
    },
    {
        key: 'anthropic',
        name: 'Anthropic (Claude)',
        envVar: 'ANTHROPIC_API_KEY',
        modelEnvVar: 'ANTHROPIC_MODEL',
        required: true,
        description: 'Für Text-Enrichment & Formatierung',
        models: [
            { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', description: 'Schnell & günstig', tier: 'budget' },
            { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', description: 'Neuer & schneller', tier: 'budget' },
            { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', description: 'Ausgewogen', tier: 'standard' },
            { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', description: 'Sehr gut', tier: 'standard' },
            { id: 'claude-opus-4-20250514', name: 'Claude Opus 4', description: 'Beste Qualität', tier: 'premium' },
        ],
        defaultModel: 'claude-3-haiku-20240307'
    },
    {
        key: 'google',
        name: 'Google Gemini',
        envVar: 'GOOGLE_API_KEY',
        modelEnvVar: 'GOOGLE_MODEL',
        required: false,
        description: 'Optional: Alternative zu Claude',
        models: [
            { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite', description: 'Schnell & günstig', tier: 'budget' },
            { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', description: 'Ausgewogen', tier: 'standard' },
            { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', description: 'Beste Qualität', tier: 'premium' },
        ],
        defaultModel: 'gemini-2.5-flash'
    }
];

const TIER_COLORS = {
    budget: 'bg-green-500/20 text-green-400 border-green-500/30',
    standard: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    premium: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
};

const TIER_LABELS = {
    budget: '💰 Günstig',
    standard: '⚖️ Standard',
    premium: '👑 Premium',
};

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
    const [keyValues, setKeyValues] = useState<Record<string, string>>({});
    const [keyStatus, setKeyStatus] = useState<Record<string, boolean>>({});
    const [selectedModels, setSelectedModels] = useState<Record<string, string>>({});
    const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [loading, setLoading] = useState(true);

    // API Key Status laden
    useEffect(() => {
        if (isOpen) {
            loadKeyStatus();
        }
    }, [isOpen]);

    const loadKeyStatus = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/settings/keys');
            if (response.ok) {
                const data = await response.json();
                setKeyStatus(data.status || {});
                // Lade gespeicherte Modelle
                const models: Record<string, string> = {};
                API_KEYS.forEach(config => {
                    models[config.key] = data.models?.[config.key] || config.defaultModel;
                });
                setSelectedModels(models);
            }
        } catch (error) {
            console.error('Failed to load key status:', error);
        }
        setLoading(false);
    };

    const handleSave = async (keyConfig: ApiKeyConfig) => {
        const value = keyValues[keyConfig.key];
        if (!value?.trim()) {
            setMessage({ type: 'error', text: 'Bitte gib einen API-Key ein' });
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            const response = await fetch('/api/settings/keys', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    key: keyConfig.envVar,
                    value: value.trim()
                })
            });

            if (response.ok) {
                setMessage({ type: 'success', text: `${keyConfig.name} API-Key gespeichert!` });
                setKeyValues(prev => ({ ...prev, [keyConfig.key]: '' }));
                setKeyStatus(prev => ({ ...prev, [keyConfig.key]: true }));
            } else {
                const data = await response.json();
                setMessage({ type: 'error', text: data.error || 'Fehler beim Speichern' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Verbindungsfehler' });
        }

        setSaving(false);
        setTimeout(() => setMessage(null), 3000);
    };

    const handleModelChange = async (keyConfig: ApiKeyConfig, modelId: string) => {
        setSelectedModels(prev => ({ ...prev, [keyConfig.key]: modelId }));
        setOpenDropdown(null);

        try {
            const response = await fetch('/api/settings/keys', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    key: keyConfig.modelEnvVar,
                    value: modelId
                })
            });

            if (response.ok) {
                setMessage({ type: 'success', text: `${keyConfig.name} Modell geändert!` });
            } else {
                setMessage({ type: 'error', text: 'Fehler beim Speichern des Modells' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Verbindungsfehler' });
        }

        setTimeout(() => setMessage(null), 2000);
    };

    const handleDelete = async (keyConfig: ApiKeyConfig) => {
        setDeleting(keyConfig.key);
        setMessage(null);

        try {
            const response = await fetch('/api/settings/keys', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: keyConfig.envVar })
            });

            if (response.ok) {
                setMessage({ type: 'success', text: `${keyConfig.name} API-Key gelöscht` });
                setKeyStatus(prev => ({ ...prev, [keyConfig.key]: false }));
            } else {
                setMessage({ type: 'error', text: 'Fehler beim Löschen' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Verbindungsfehler' });
        }

        setDeleting(null);
        setTimeout(() => setMessage(null), 3000);
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 flex items-center justify-center z-[100]">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                    onClick={onClose}
                />

                {/* Modal */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative bg-[#0d0d15] border border-cyan-500/30 rounded-2xl shadow-2xl w-[550px] max-h-[85vh] overflow-hidden"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-white/10">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                                <Key className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-white">Einstellungen</h2>
                                <p className="text-xs text-white/50">API-Keys & Modelle verwalten</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-4 space-y-4 overflow-y-auto max-h-[65vh]">
                        
                        {/* Info Box */}
                        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3 flex items-start gap-3">
                            <Key className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                            <div className="text-xs text-cyan-200/80">
                                <p className="font-medium text-cyan-300 mb-1">Info:</p>
                                <p>API-Keys werden lokal gespeichert und sind sofort aktiv. Deine Keys verlassen niemals deinen Computer.</p>
                            </div>
                        </div>

                        {/* Message */}
                        <AnimatePresence>
                            {message && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className={cn(
                                        "p-3 rounded-lg flex items-center gap-2 text-sm",
                                        message.type === 'success' 
                                            ? "bg-green-500/20 text-green-300 border border-green-500/30"
                                            : "bg-red-500/20 text-red-300 border border-red-500/30"
                                    )}
                                >
                                    {message.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                                    {message.text}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* API Keys */}
                        {loading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {API_KEYS.map((keyConfig) => (
                                    <div 
                                        key={keyConfig.key}
                                        className="bg-black/30 border border-white/10 rounded-xl p-4"
                                    >
                                        {/* Key Header */}
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium text-white">{keyConfig.name}</span>
                                                {keyConfig.required ? (
                                                    <span className="text-[10px] px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded">REQUIRED</span>
                                                ) : (
                                                    <span className="text-[10px] px-1.5 py-0.5 bg-white/10 text-white/50 rounded">OPTIONAL</span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                {keyStatus[keyConfig.key] ? (
                                                    <span className="flex items-center gap-1 text-xs text-green-400">
                                                        <CheckCircle size={14} /> Gesetzt
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-xs text-red-400">
                                                        <XCircle size={14} /> Fehlt
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-xs text-white/40 mb-3">{keyConfig.description}</p>

                                        {/* API Key Input */}
                                        <div className="flex gap-2 mb-3">
                                            <div className="flex-1 relative">
                                                <input
                                                    type={showKeys[keyConfig.key] ? 'text' : 'password'}
                                                    value={keyValues[keyConfig.key] || ''}
                                                    onChange={(e) => setKeyValues(prev => ({ ...prev, [keyConfig.key]: e.target.value }))}
                                                    placeholder={keyStatus[keyConfig.key] ? '••••••••••••••••' : 'API-Key eingeben...'}
                                                    className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                                                />
                                                <button
                                                    onClick={() => setShowKeys(prev => ({ ...prev, [keyConfig.key]: !prev[keyConfig.key] }))}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white/60"
                                                >
                                                    {showKeys[keyConfig.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                            
                                            {/* Save Button */}
                                            <button
                                                onClick={() => handleSave(keyConfig)}
                                                disabled={saving || !keyValues[keyConfig.key]?.trim()}
                                                className={cn(
                                                    "px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm font-medium transition-all",
                                                    keyValues[keyConfig.key]?.trim()
                                                        ? "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/30"
                                                        : "bg-white/5 text-white/30 border border-white/10 cursor-not-allowed"
                                                )}
                                            >
                                                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                            </button>

                                            {/* Delete Button */}
                                            {keyStatus[keyConfig.key] && (
                                                <button
                                                    onClick={() => handleDelete(keyConfig)}
                                                    disabled={deleting === keyConfig.key}
                                                    className="px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30 transition-all"
                                                >
                                                    {deleting === keyConfig.key ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                                </button>
                                            )}
                                        </div>

                                        {/* Model Selection - nur wenn mehr als 1 Modell verfügbar */}
                                        {keyConfig.models.length > 1 && (
                                            <div className="relative">
                                                <label className="flex items-center gap-1.5 text-xs text-white/50 mb-1.5">
                                                    <Cpu size={12} />
                                                    Modell auswählen
                                                </label>
                                                <div className="relative">
                                                    <button
                                                        onClick={() => setOpenDropdown(openDropdown === keyConfig.key ? null : keyConfig.key)}
                                                        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-left flex items-center justify-between hover:border-cyan-500/30 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            {(() => {
                                                                const model = keyConfig.models.find(m => m.id === selectedModels[keyConfig.key]);
                                                                return (
                                                                    <>
                                                                        <span className={cn(
                                                                            "text-[10px] px-1.5 py-0.5 rounded border",
                                                                            TIER_COLORS[model?.tier || 'standard']
                                                                        )}>
                                                                            {TIER_LABELS[model?.tier || 'standard']}
                                                                        </span>
                                                                        <span className="text-white">{model?.name || 'Auswählen...'}</span>
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>
                                                        <ChevronDown size={16} className={cn(
                                                            "text-white/50 transition-transform",
                                                            openDropdown === keyConfig.key && "rotate-180"
                                                        )} />
                                                    </button>

                                                    {/* Dropdown */}
                                                    <AnimatePresence>
                                                        {openDropdown === keyConfig.key && (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: -5 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -5 }}
                                                                className="absolute top-full left-0 right-0 mt-1 bg-[#0d0d15] border border-white/20 rounded-lg shadow-xl overflow-hidden z-50"
                                                            >
                                                                {keyConfig.models.map((model) => (
                                                                    <button
                                                                        key={model.id}
                                                                        onClick={() => handleModelChange(keyConfig, model.id)}
                                                                        className={cn(
                                                                            "w-full px-3 py-2.5 text-left hover:bg-white/10 transition-colors flex items-center justify-between",
                                                                            selectedModels[keyConfig.key] === model.id && "bg-cyan-500/10"
                                                                        )}
                                                                    >
                                                                        <div className="flex items-center gap-2">
                                                                            <span className={cn(
                                                                                "text-[10px] px-1.5 py-0.5 rounded border",
                                                                                TIER_COLORS[model.tier]
                                                                            )}>
                                                                                {TIER_LABELS[model.tier]}
                                                                            </span>
                                                                            <div>
                                                                                <div className="text-sm text-white">{model.name}</div>
                                                                                <div className="text-xs text-white/40">{model.description}</div>
                                                                            </div>
                                                                        </div>
                                                                        {selectedModels[keyConfig.key] === model.id && (
                                                                            <CheckCircle size={16} className="text-cyan-400" />
                                                                        )}
                                                                    </button>
                                                                ))}
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-4 border-t border-white/10 bg-black/20">
                        <p className="text-xs text-white/30 text-center">
                            Änderungen werden in <code className="text-cyan-400/60">~/Library/Application Support/BUDDY/</code> gespeichert
                        </p>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
