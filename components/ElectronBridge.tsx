"use client";

import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { services } from '@/lib/services';

/**
 * Global component that registers the Electron hotkey listener
 * and directly triggers recording via the store
 */
export default function ElectronBridge() {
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
        selectedCategoryId
    } = useStore();

    useEffect(() => {
        console.log('🌉 ElectronBridge: Initializing...');
        
        if (typeof window !== 'undefined' && window.electron) {
            console.log('🌉 ElectronBridge: Electron API found, registering hotkey listener...');
            
            window.electron.onToggleRecording(async () => {
                console.log('🌉 ElectronBridge: Hotkey received!');
                
                // Get current state directly from store
                const state = useStore.getState();
                console.log('🌉 Current isListening:', state.isListening);
                
                if (state.isListening) {
                    // STOP recording
                    console.log('🛑 Stopping recording...');
                    state.setListening(false);
                    state.setProcessing(true);
                    
                    try {
                        const rawText = await services.stopRecording();
                        console.log('📝 Transcription:', rawText);
                        
                        if (rawText) {
                            state.setOriginalText(rawText);
                            
                            if (state.activeTab !== null) {
                                const result = await services.enrichWithAI(rawText, state.activeTab, state.context);
                                state.setCleanedText(result.content);
                                state.setFormattedText(result.content);
                                useStore.setState({ aiResponse: result.content });
                            } else {
                                const cleanedText = await services.cleanText(rawText, state.selectedCategoryId || undefined);
                                state.setCleanedText(cleanedText);
                                useStore.setState({ aiResponse: cleanedText, needsFormatting: false });
                            }
                        }
                    } catch (error) {
                        console.error('Recording error:', error);
                    }
                    
                    state.setProcessing(false);
                } else {
                    // START recording
                    console.log('🎤 Starting recording...');
                    state.clearTexts();
                    state.setListening(true);
                    
                    try {
                        await services.startRecording();
                    } catch (error) {
                        console.error('Failed to start recording:', error);
                        state.setListening(false);
                    }
                }
            });
            
            console.log('✅ ElectronBridge: Hotkey listener registered!');
        } else {
            console.log('⚠️ ElectronBridge: No Electron API (browser mode)');
        }
        
        return () => {
            console.log('🌉 ElectronBridge: Cleanup');
            if (typeof window !== 'undefined' && window.electron) {
                window.electron.removeToggleRecordingListener();
            }
        };
    }, []);
    
    // This component doesn't render anything
    return null;
}
