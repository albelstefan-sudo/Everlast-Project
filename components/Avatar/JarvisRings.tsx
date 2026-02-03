"use client";
import { motion } from 'framer-motion';

export default function JarvisRings({ isListening, isProcessing }: { isListening: boolean, isProcessing: boolean }) {
    return (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
            {/* Base Glow */}
            <div className="absolute w-[500px] h-[500px] bg-viola-blue/5 rounded-full blur-[100px]" />

            {/* --- SVG Layer for Crisp Graphics --- */}
            <svg className="absolute w-[440px] h-[440px]" viewBox="0 0 440 440">
                <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{ stopColor: '#00FFFF', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#0080FF', stopOpacity: 0.5 }} />
                    </linearGradient>
                    <filter id="glow">
                        <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Outer Tick Ring - Static but complex */}
                <motion.circle
                    cx="220" cy="220" r="215"
                    fill="none" stroke="#00FFFF" strokeWidth="1" strokeOpacity="0.1"
                    strokeDasharray="2 8"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
                    style={{ originX: "220px", originY: "220px" }}
                />

                {/* Rotating Dashed Ring 1 */}
                <motion.circle
                    cx="220" cy="220" r="190"
                    fill="none" stroke="url(#grad1)" strokeWidth="1.5"
                    strokeDasharray="40 20 10 20"
                    strokeLinecap="round"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
                    style={{ originX: "220px", originY: "220px" }}
                />

                {/* Counter-Rotating Tech Ring 2 */}
                <motion.circle
                    cx="220" cy="220" r="170"
                    fill="none" stroke="#0080FF" strokeWidth="2" strokeOpacity="0.3"
                    strokeDasharray="100 280" // Partial arc
                    strokeLinecap="square"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                    style={{ originX: "220px", originY: "220px" }}
                />

                {/* Inner Pulse Ring */}
                <motion.circle
                    cx="220" cy="220" r="140"
                    fill="none" stroke="#00FFFF" strokeWidth="1"
                    strokeOpacity={isListening ? 0.8 : 0.2}
                    animate={{ r: isListening ? [140, 145, 140] : 140, opacity: isListening ? [0.8, 1, 0.8] : 0.2 }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                />


                {/* Processing Spinner Ring */}
                {isProcessing && (
                    <motion.circle
                        cx="220" cy="220" r="160"
                        fill="none" stroke="#f472b6" strokeWidth="3"
                        strokeDasharray="20 20"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        style={{ originX: "220px", originY: "220px", filter: "url(#glow)" }}
                    />
                )}
            </svg>

            {/* --- HTML/CSS Overlays for extra depth --- */}

            {/* The "Shield" glass effect */}
            <div className="absolute w-[300px] h-[300px] rounded-full border border-white/5 bg-white/1 backdrop-blur-[1px]" />

        </div>
    );
}
