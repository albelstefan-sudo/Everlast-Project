"use client";
import { useEffect, useState, useRef } from 'react';
import { motion, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { useStore } from '@/lib/store';
import Image from 'next/image';

// ============================================
// BUDDY - THE IMAGE BLOB COMPONENT
// Uses user-provided "Blob" image as body + interactive sweet eyes
// ============================================

export default function ExpressiveFace() {
    const {
        buddyEmotion,
        lastActivityTime,
        setBuddyEmotion,
        getSelectedCategory,
        isListening,
        isProcessing,
        isFormatting,
    } = useStore();

    const containerRef = useRef<HTMLDivElement>(null);
    const [isBlinking, setIsBlinking] = useState(false);

    // Spring animations for smooth mouse tracking
    const mouseX = useSpring(0, { stiffness: 100, damping: 20 });
    const mouseY = useSpring(0, { stiffness: 100, damping: 20 });

    // Transform mouse position to face movement (subtle parallax)
    const faceX = useTransform(mouseX, [-1, 1], [-8, 8]);
    const faceY = useTransform(mouseY, [-1, 1], [-5, 5]);

    // Transform mouse position to pupils (more range for cuteness)
    const pupilsX = useTransform(mouseX, [-1, 1], [-6, 6]);
    const pupilsY = useTransform(mouseY, [-1, 1], [-4, 4]);

    // Get category color
    const selectedCategory = getSelectedCategory();
    const baseColor = selectedCategory?.color || '#00FFFF';

    // ============================================
    // MOUSE TRACKING
    // ============================================
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!containerRef.current) return;

            const rect = containerRef.current.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            // Normalize coordinates between -1 and 1
            const normalizedX = Math.max(-1, Math.min(1, (e.clientX - centerX) / 250));
            const normalizedY = Math.max(-1, Math.min(1, (e.clientY - centerY) / 250));

            mouseX.set(normalizedX);
            mouseY.set(normalizedY);
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, [mouseX, mouseY]);

    // ============================================
    // BLINKING LOGIC
    // ============================================
    useEffect(() => {
        if (buddyEmotion === 'sleepy' || buddyEmotion === 'happy') return;

        const blinkLoop = () => {
            setIsBlinking(true);
            setTimeout(() => setIsBlinking(false), 200); // Slower blink is cuter

            if (Math.random() > 0.8) {
                setTimeout(() => {
                    setIsBlinking(true);
                    setTimeout(() => setIsBlinking(false), 200);
                }, 350);
            }

            const nextBlink = 3000 + Math.random() * 4000;
            timeoutId = setTimeout(blinkLoop, nextBlink);
        };

        let timeoutId = setTimeout(blinkLoop, 3000);
        return () => clearTimeout(timeoutId);
    }, [buddyEmotion]);

    // ============================================
    // SLEEPY LOGIC
    // ============================================
    useEffect(() => {
        const checkSleepy = setInterval(() => {
            const timeSinceActivity = Date.now() - lastActivityTime;
            if (timeSinceActivity > 30000 && buddyEmotion === 'idle') {
                setBuddyEmotion('sleepy');
            }
        }, 5000);
        return () => clearInterval(checkSleepy);
    }, [lastActivityTime, buddyEmotion, setBuddyEmotion]);

    useEffect(() => {
        if (buddyEmotion === 'sleepy' && (isListening || isProcessing || isFormatting)) {
            setBuddyEmotion('idle');
        }
    }, [isListening, isProcessing, isFormatting, buddyEmotion, setBuddyEmotion]);

    // Body Animation Variants (Breath/Wobble applied to the Image)
    const bodyVariants = {
        idle: {
            scale: [1, 1.03, 1],
            y: [0, -3, 0],
            rotate: [0, 1, -1, 0],
            transition: { duration: 4, repeat: Infinity, ease: "easeInOut" }
        },
        happy: {
            scale: [1, 1.08, 0.95, 1],
            y: [0, -15, 0],
            transition: { duration: 0.8, repeat: Infinity, ease: "easeInOut" }
        },
        sleepy: {
            scale: [1, 1.02, 1],
            y: [0, 2, 0],
            filter: "brightness(0.9)",
            transition: { duration: 5, repeat: Infinity, ease: "easeInOut" }
        },
        listening: {
            scale: [1, 1.05, 1],
            filter: "brightness(1.1)",
            transition: { duration: 2, repeat: Infinity, ease: "easeInOut" }
        },
        processing: {
            scale: [0.98, 1.02, 0.98],
            filter: "brightness(1.2) hue-rotate(15deg)",
            transition: { duration: 0.6, repeat: Infinity, ease: "easeInOut" }
        }
    };

    const isHappy = buddyEmotion === 'happy';

    // SVG Paths for Mouth
    const getMouthPath = () => {
        switch (buddyEmotion) {
            case 'happy': return "M 70,140 Q 100,165 130,140"; // Big smile
            case 'listening': return "M 90,145 Q 100,155 110,145 Q 100,135 90,145 Z"; // O mouth
            case 'sleepy': return "M 92,145 Q 100,150 108,145"; // Small sleepy mouth
            case 'confused': return "M 75,145 Q 90,135 100,145 T 125,145"; // Wavy
            case 'processing': return "M 85,145 L 115,145"; // Flat line
            default: return "M 85,145 Q 100,155 115,145"; // Cute small smile
        }
    };

    return (
        <div
            ref={containerRef}
            className="relative w-64 h-64 flex items-center justify-center select-none pointer-events-none"
        >
            {/* === GLOW BEHIND === */}
            <motion.div
                className="absolute inset-0 rounded-full blur-3xl opacity-40"
                style={{
                    backgroundColor: baseColor,
                    scale: 0.8
                }}
                animate={{
                    scale: isListening ? 1.2 : isProcessing ? 1.1 : 0.8,
                    opacity: isListening ? 0.6 : 0.3
                }}
                transition={{ duration: 1 }}
            />

            {/* === IMAGE BODY === */}
            <motion.div
                className="relative w-full h-full z-10 flex items-center justify-center"
                animate={buddyEmotion}
                variants={bodyVariants}
                style={{}}
            >
                {/* The "Blob" body provided by user (with screen blend mode to hide black box) */}
                <Image
                    src="/buddy_body_v2.png"
                    alt="Buddy"
                    width={250}
                    height={250}
                    className="drop-shadow-2xl object-contain"
                    priority
                />

                {/* === FACE OVERLAY === */}
                {/* Positioned absolutely over the image to align with where face should be */}
                <motion.div
                    className="absolute inset-0 z-20"
                    style={{ x: faceX, y: faceY }}
                >
                    <svg width="100%" height="100%" viewBox="0 0 200 200" className="overflow-visible">

                        {/* --- EYES (Big Sweet Eyes) --- */}
                        <g transform="translate(0, -10)"> {/* Shift face up slightly */}

                            {/* LEFT EYE - Moved slightly left (55 -> 52) */}
                            <g transform="translate(52, 75)">
                                {isHappy ? (
                                    <path d="M 0,15 Q 18,0 36,15" fill="none" stroke="#1a2030" strokeWidth="5" strokeLinecap="round" />
                                ) : buddyEmotion === 'sleepy' ? (
                                    <path d="M 0,15 Q 18,20 36,15" fill="none" stroke="#1a2030" strokeWidth="4" strokeLinecap="round" />
                                ) : (
                                    <motion.g animate={{ scaleY: isBlinking ? 0.1 : 1 }} transition={{ duration: 0.1 }}>
                                        {/* Sclera (White) - Reduced radius 24 -> 19 */}
                                        <circle cx="18" cy="18" r="19" fill="white" stroke="#1a2030" strokeWidth="2.5" />

                                        {/* Iris/Pupil (Big & Cute) - Reduced 16 -> 13 */}
                                        <motion.g style={{ x: pupilsX, y: pupilsY }}>
                                            <circle cx="18" cy="18" r="13" fill="#1a2030" />
                                            {/* Big Highlight */}
                                            <circle cx="12" cy="12" r="5" fill="white" opacity="0.95" />
                                            {/* Small Highlight */}
                                            <circle cx="23" cy="21" r="2.5" fill="white" opacity="0.7" />
                                        </motion.g>
                                    </motion.g>
                                )}
                            </g>

                            {/* RIGHT EYE - Moved slightly right (100 -> 103) */}
                            <g transform="translate(103, 75)">
                                {isHappy ? (
                                    <path d="M 0,15 Q 18,0 36,15" fill="none" stroke="#1a2030" strokeWidth="5" strokeLinecap="round" />
                                ) : buddyEmotion === 'sleepy' ? (
                                    <path d="M 0,15 Q 18,20 36,15" fill="none" stroke="#1a2030" strokeWidth="4" strokeLinecap="round" />
                                ) : (
                                    <motion.g animate={{
                                        scaleY: isBlinking ? 0.1 : 1,
                                        scaleX: buddyEmotion === 'confused' ? 0.9 : 1
                                    }} transition={{ duration: 0.1 }}>
                                        {/* Sclera (White) - Reduced radius 24 -> 19 */}
                                        <circle cx="18" cy="18" r="19" fill="white" stroke="#1a2030" strokeWidth="2.5" />

                                        {/* Iris/Pupil - Reduced 16 -> 13 */}
                                        <motion.g style={{ x: pupilsX, y: pupilsY }}>
                                            <circle cx="18" cy="18" r="13" fill="#1a2030" />
                                            {/* Big Highlight */}
                                            <circle cx="12" cy="12" r="5" fill="white" opacity="0.95" />
                                            {/* Small Highlight */}
                                            <circle cx="23" cy="21" r="2.5" fill="white" opacity="0.7" />
                                        </motion.g>
                                    </motion.g>
                                )}
                            </g>

                            {/* --- MOUTH --- */}
                            <motion.path
                                d={getMouthPath()}
                                fill={buddyEmotion === 'listening' ? '#372020' : 'none'}
                                stroke="#1a2030"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                animate={{ d: getMouthPath() }}
                                transition={{ duration: 0.3, type: "spring", stiffness: 200 }}
                            />

                            {/* --- CHEEKS (Only visible when happy/shy) --- */}
                            <motion.g opacity={isHappy ? 0.4 : 0} animate={{ opacity: isHappy ? 0.4 : 0 }}>
                                <ellipse cx="50" cy="115" rx="12" ry="8" fill="#ffb7b2" />
                                <ellipse cx="150" cy="115" rx="12" ry="8" fill="#ffb7b2" />
                            </motion.g>

                        </g>
                    </svg>
                </motion.div>
            </motion.div>

            {/* === SLEEPY Zzz PARTICLES === */}
            <AnimatePresence>
                {buddyEmotion === 'sleepy' && (
                    <div className="absolute top-0 right-2 z-30">
                        {[0, 1, 2].map((i) => (
                            <motion.span
                                key={`z-${i}`}
                                className="absolute font-bold font-mono"
                                style={{
                                    color: baseColor,
                                    fontSize: 24,
                                    textShadow: `0 0 5px ${baseColor}`
                                }}
                                initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                                animate={{
                                    opacity: [0, 1, 0],
                                    x: [0, 25 + i * 15],
                                    y: [0, -40 - i * 20],
                                    scale: [0.5, 1.2, 1]
                                }}
                                transition={{
                                    duration: 3,
                                    repeat: Infinity,
                                    delay: i * 1.2,
                                    ease: "easeOut"
                                }}
                            >
                                Z
                            </motion.span>
                        ))}
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
