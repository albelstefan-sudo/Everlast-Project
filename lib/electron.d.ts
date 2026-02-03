// Global type declarations for Electron API

declare global {
    interface Window {
        electron?: {
            // Window controls
            minimize: () => void;
            maximize: () => void;
            close: () => void;
            
            // Hotkey listener for voice recording toggle
            onToggleRecording: (callback: () => void) => void;
            removeToggleRecordingListener: () => void;
        };
    }
}

export {};
