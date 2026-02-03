"use client";
import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

interface FuturisticButtonProps {
    variant?: 'primary' | 'secondary' | 'ghost';
    isActive?: boolean;
    icon?: React.ElementType;
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
}

export default function FuturisticButton({
    variant = 'primary',
    isActive = false,
    icon: Icon,
    children,
    className,
    onClick,
    disabled,
    type = 'button',
}: FuturisticButtonProps) {

    // Base styles for the rounded, premium look
    const baseStyles = "relative flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-wide transition-all duration-300 group overflow-hidden rounded-2xl backdrop-blur-md shadow-lg";

    // Variant definitions
    const variants = {
        primary: isActive
            ? "bg-cyan-500 text-black border border-cyan-400 shadow-[0_0_30px_rgba(0,255,255,0.6)] font-bold"
            : "bg-cyan-950/40 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500 hover:text-black hover:shadow-[0_0_20px_rgba(0,255,255,0.4)] hover:border-cyan-400 backdrop-blur-md",

        secondary: isActive
            ? "bg-violet-500 text-white border border-violet-400 shadow-[0_0_30px_rgba(139,92,246,0.6)] font-bold"
            : "bg-violet-950/40 text-violet-300 border border-violet-500/30 hover:bg-violet-500 hover:text-white hover:shadow-[0_0_20px_rgba(139,92,246,0.4)] hover:border-violet-400 backdrop-blur-md",

        ghost: "bg-transparent text-white/40 hover:text-white border border-transparent hover:bg-white/10 rounded-xl"
    };

    return (
        <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.97 }}
            className={cn(baseStyles, variants[variant], className)}
            onClick={onClick}
            disabled={disabled}
            type={type}
        >
            {/* Inner Glow Gradient for depth (Standard on all non-ghost) */}
            {variant !== 'ghost' && (
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent opacity-50 pointer-events-none" />
            )}

            {/* Active Bottom Bar Indicator */}
            {isActive && variant !== 'ghost' && (
                <motion.div
                    layoutId={`active-indicator-${variant}`}
                    className={cn(
                        "absolute bottom-0 left-3 right-3 h-[2px] rounded-full box-glow",
                        variant === 'primary' ? "bg-cyan-400" : "bg-violet-400"
                    )}
                />
            )}

            {Icon && (
                <Icon
                    size={18}
                    className={cn(
                        "transition-transform duration-300 group-hover:scale-110",
                        isActive && "text-current drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
                    )}
                />
            )}

            <span className="relative z-10">{children}</span>
        </motion.button>
    );
}
