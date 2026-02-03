"use client";

import { useState } from 'react';
import { X, Minus, Maximize2, Settings, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '@/lib/store';
import StatsModal from '@/components/Stats/StatsModal';
import { SettingsModal } from '@/components/Settings';

export default function Header() {
    const { getSelectedCategory } = useStore();
    const [showStats, setShowStats] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    
    // Get category color for accent
    const selectedCategory = getSelectedCategory();
    const accentColor = selectedCategory?.color || '#00FFFF';
    
    const handleMinimize = () => {
        if (window.electron) window.electron.minimize();
    };

    const handleMaximize = () => {
        if (window.electron) window.electron.maximize();
    };

    const handleClose = () => {
        if (window.electron) window.electron.close();
    };

    return (
        <>
            {/* ENTIRE HEADER IS DRAGGABLE */}
            <header className="h-14 flex items-center justify-between px-4 shrink-0 z-50 border-b border-white/5 relative app-drag-region">
                
                {/* Left: Version indicator */}
                <div className="flex items-center gap-3 h-full select-none">
                    <motion.div 
                        className="w-2.5 h-2.5 rounded-full shadow-lg"
                        style={{ 
                            backgroundColor: accentColor,
                            boxShadow: `0 0 10px ${accentColor}`,
                        }}
                        animate={{ 
                            scale: [1, 1.2, 1],
                            opacity: [0.7, 1, 0.7],
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                    />
                    <span className="text-xs text-white/30 font-mono">v1.0</span>
                </div>
                
                {/* Center: B.U.D.D.Y. Title */}
                <motion.div 
                    className="absolute top-1/2 -translate-y-1/2 flex items-baseline gap-3 select-none pointer-events-none"
                    style={{ left: 'calc(50% + 144px)' }}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0, x: '-50%' }}
                >
                    <span 
                        className="text-2xl font-bold tracking-[0.2em] text-cyan-400"
                        style={{ textShadow: '0 0 25px rgba(0, 255, 255, 0.6)' }}
                    >
                        B.U.D.D.Y.
                    </span>
                    <span className="text-sm text-white/50 tracking-wide">
                        Brainy Utility for Dictation & Data Yield
                    </span>
                </motion.div>

                {/* Right: Window Controls - NOT DRAGGABLE */}
                <div className="flex items-center gap-3 no-drag text-white/40">
                    {/* Stats Button */}
                    <motion.button 
                        onClick={() => setShowStats(true)}
                        className="hover:text-cyan-400 transition-colors p-1.5 rounded-lg hover:bg-cyan-500/10 relative group"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <BarChart3 size={16} />
                        <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] bg-black/80 px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            Statistik
                        </span>
                    </motion.button>
                    
                    {/* Settings Button */}
                    <motion.button 
                        onClick={() => setShowSettings(true)}
                        className="hover:text-cyan-400 transition-colors p-1.5 rounded-lg hover:bg-cyan-500/10 relative group"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        <Settings size={16} />
                        <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] bg-black/80 px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            Einstellungen
                        </span>
                    </motion.button>
                    
                    <div className="w-px h-4 bg-white/10" />
                    
                    <button onClick={handleMinimize} className="hover:text-white transition-colors p-1 rounded hover:bg-white/5">
                        <Minus size={16} />
                    </button>
                    <button onClick={handleMaximize} className="hover:text-white transition-colors p-1 rounded hover:bg-white/5">
                        <Maximize2 size={14} />
                    </button>
                    <button onClick={handleClose} className="hover:text-red-400 transition-colors p-1 rounded hover:bg-red-500/10">
                        <X size={16} />
                    </button>
                </div>
            </header>
            
            {/* Stats Modal */}
            <StatsModal isOpen={showStats} onClose={() => setShowStats(false)} />
            
            {/* Settings Modal */}
            <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
        </>
    );
}
