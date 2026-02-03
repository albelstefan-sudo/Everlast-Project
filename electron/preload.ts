// =============================================================================
// B.U.D.D.Y. - Electron Preload Script
// =============================================================================
// Sicherer Bridge zwischen Main Process und Renderer (Frontend)
// Exponiert nur explizit definierte APIs via contextBridge
// =============================================================================

import { contextBridge, ipcRenderer } from 'electron';

console.log('🔌 PRELOAD SCRIPT LOADING...');

// Exponiere sichere APIs ans Frontend
contextBridge.exposeInMainWorld('electron', {
    // ============================================
    // WINDOW CONTROLS
    // ============================================
    minimize: () => ipcRenderer.invoke('window-minimize'),
    maximize: () => ipcRenderer.invoke('window-maximize'),
    close: () => ipcRenderer.invoke('window-close'),
    
    // ============================================
    // HOTKEY LISTENER
    // ============================================
    // Allows React to listen for recording toggle from global hotkey
    onToggleRecording: (callback: () => void) => {
        console.log('🎤 Setting up toggle-recording listener in preload...');
        ipcRenderer.on('toggle-recording', () => {
            console.log('🎤 PRELOAD: Toggle recording event received!');
            callback();
        });
    },
    
    // Remove listener when component unmounts
    removeToggleRecordingListener: () => {
        ipcRenderer.removeAllListeners('toggle-recording');
    },
    
    // ============================================
    // APP INFO
    // ============================================
    getAppInfo: () => ipcRenderer.invoke('get-app-info'),
    
    // ============================================
    // PLATFORM CHECK
    // ============================================
    platform: process.platform,
    isElectron: true,
});

console.log('✅ PRELOAD SCRIPT LOADED - window.electron should be available');
console.log('📱 Platform:', process.platform);
