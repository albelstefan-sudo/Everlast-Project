"use client";
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '@/lib/store';
import ExpressiveFace from './ExpressiveFace';

export default function Avatar() {
    const {
        isListening,
        isProcessing,
        aiResponse,
        buddyEmotion,
        setBuddyEmotion,
        getSelectedCategory,
    } = useStore();

    // Get category color for the title glow
    const selectedCategory = getSelectedCategory();
    const glowColor = selectedCategory?.color || '#00FFFF';

    // Effect to handle speaking state
    useEffect(() => {
        if (!isProcessing && aiResponse && buddyEmotion === 'idle') {
            setBuddyEmotion('happy');
            const timer = setTimeout(() => setBuddyEmotion('idle'), 2000);
            return () => clearTimeout(timer);
        }
    }, [aiResponse]);

    return (
        <div className="relative flex items-center justify-center gap-6 py-2">
            
            {/* ===== LEFT: B.U.D.D.Y. TITLE SIGNET ===== */}
            <motion.div
                className="relative z-20 flex flex-col items-center justify-center"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
            >
                <div
                    className="flex flex-col items-center justify-center px-6 py-3 rounded-full border backdrop-blur-md transition-all duration-300"
                    style={{
                        background: `linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(0, 0, 0, 0.4) 100%)`,
                        borderColor: `${glowColor}30`,
                        boxShadow: `0 0 20px ${glowColor}15, inset 0 0 15px ${glowColor}08`
                    }}
                >
                    <motion.h1
                        className="text-2xl font-bold tracking-[0.15em]"
                        style={{
                            color: glowColor,
                            textShadow: `0 0 15px ${glowColor}60`
                        }}
                    >
                        B.U.D.D.Y.
                    </motion.h1>
                    <motion.p
                        className="text-[0.5rem] font-mono uppercase tracking-wider text-white/40 text-center whitespace-nowrap mt-1"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.5 }}
                    >
                        Brainy Utility for Dictation & Data Yield
                    </motion.p>
                </div>
            </motion.div>

            {/* ===== CENTER: AVATAR (COMPACT) ===== */}
            <div className="relative w-32 h-32 flex items-center justify-center">
                {/* Background Glow */}
                <motion.div
                    className="absolute inset-0 rounded-full blur-2xl"
                    style={{ backgroundColor: `${glowColor}10` }}
                    animate={{
                        scale: isListening ? [1, 1.15, 1] : isProcessing ? [1, 1.08, 1] : 1,
                        opacity: isListening ? 0.4 : isProcessing ? 0.25 : 0.1,
                    }}
                    transition={{
                        duration: isListening ? 0.5 : 2,
                        repeat: isListening || isProcessing ? Infinity : 0,
                        ease: "easeInOut"
                    }}
                />

                {/* Friendly Face */}
                <div className="absolute inset-0 flex items-center justify-center z-10 scale-[0.55]">
                    <ExpressiveFace />
                </div>
            </div>

            {/* ===== RIGHT: STATUS ===== */}
            <motion.div
                className="flex flex-col items-center gap-1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
            >
                {/* Status Dot */}
                <motion.div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: glowColor }}
                    animate={{
                        scale: isListening || isProcessing ? [1, 1.4, 1] : 1,
                        opacity: isListening || isProcessing ? [0.5, 1, 0.5] : 0.5,
                    }}
                    transition={{ duration: 0.6, repeat: Infinity }}
                />
                
                {/* Status Text */}
                <span className="text-[10px] font-mono text-white/40 whitespace-nowrap">
                    {isListening ? 'Höre zu...' :
                        isProcessing ? 'Moment...' :
                            buddyEmotion === 'sleepy' ? 'zzZ' :
                                buddyEmotion === 'happy' ? '✓' :
                                    'Bereit'}
                </span>
            </motion.div>
        </div>
    );
}
