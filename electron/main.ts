// =============================================================================
// B.U.D.D.Y. - Electron Main Process (Production-Ready)
// =============================================================================
// FIXES:
// - Opakes Fenster (kein transparent: true!)
// - Korrekte Mikrofon-Berechtigung für macOS
// - Single Instance Lock
// - Sauberer Server-Start/Stop
// =============================================================================

import { app, BrowserWindow, ipcMain, globalShortcut, dialog, systemPreferences } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { spawn, ChildProcess, execSync } from 'child_process';
import * as net from 'net';

let mainWindow: BrowserWindow | null;
let serverProcess: ChildProcess | null = null;

const isDev = !app.isPackaged;
const PORT = isDev ? 3000 : 3456;

// ============================================
// SINGLE INSTANCE LOCK
// ============================================
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    console.log('⚠️ Another instance of BUDDY is already running. Quitting...');
    app.quit();
} else {
    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
            console.log('🔄 Second instance detected - focusing existing window');
        }
    });
}

// ============================================
// MICROPHONE PERMISSION (macOS)
// ============================================
async function requestMicrophonePermission(): Promise<boolean> {
    if (process.platform !== 'darwin') {
        return true; // Windows/Linux don't need this
    }
    
    try {
        const status = systemPreferences.getMediaAccessStatus('microphone');
        console.log('🎤 Microphone permission status:', status);
        
        if (status === 'granted') {
            return true;
        }
        
        if (status === 'not-determined') {
            // Request permission
            const granted = await systemPreferences.askForMediaAccess('microphone');
            console.log('🎤 Microphone permission granted:', granted);
            return granted;
        }
        
        if (status === 'denied' || status === 'restricted') {
            dialog.showMessageBox({
                type: 'warning',
                title: 'Mikrofon-Zugriff benötigt',
                message: 'BUDDY benötigt Zugriff auf dein Mikrofon.',
                detail: 'Bitte erlaube den Zugriff in Systemeinstellungen > Datenschutz & Sicherheit > Mikrofon.',
                buttons: ['OK']
            });
            return false;
        }
        
        return false;
    } catch (error) {
        console.error('Error requesting microphone permission:', error);
        return false;
    }
}

// ============================================
// PORT CHECK & CLEANUP
// ============================================
function isPortInUse(port: number): Promise<boolean> {
    return new Promise((resolve) => {
        const server = net.createServer();
        server.once('error', (err: NodeJS.ErrnoException) => {
            if (err.code === 'EADDRINUSE') {
                resolve(true);
            } else {
                resolve(false);
            }
        });
        server.once('listening', () => {
            server.close();
            resolve(false);
        });
        server.listen(port);
    });
}

async function killProcessOnPort(port: number): Promise<boolean> {
    try {
        if (process.platform === 'darwin' || process.platform === 'linux') {
            execSync(`lsof -ti :${port} | xargs kill -9 2>/dev/null || true`, { stdio: 'ignore' });
        } else if (process.platform === 'win32') {
            execSync(`FOR /F "tokens=5" %a IN ('netstat -ano ^| findstr :${port}') DO taskkill /F /PID %a 2>nul`, { stdio: 'ignore', shell: 'cmd.exe' });
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
        return true;
    } catch (error) {
        console.error('Could not kill process on port:', error);
        return false;
    }
}

async function ensurePortAvailable(): Promise<boolean> {
    const portInUse = await isPortInUse(PORT);
    
    if (portInUse) {
        console.log(`⚠️ Port ${PORT} is already in use. Attempting to free it...`);
        await killProcessOnPort(PORT);
        
        const stillInUse = await isPortInUse(PORT);
        if (stillInUse) {
            console.error(`❌ Could not free port ${PORT}`);
            return false;
        }
        console.log(`✅ Port ${PORT} is now available`);
    }
    
    return true;
}

// ============================================
// SERVER STARTUP
// ============================================
async function startServer(): Promise<void> {
    if (isDev) {
        console.log('🔧 Development mode - expecting Next.js dev server on port 3000');
        return;
    }

    const portAvailable = await ensurePortAvailable();
    if (!portAvailable) {
        dialog.showErrorBox(
            'BUDDY - Port belegt',
            `Port ${PORT} ist bereits belegt und konnte nicht freigegeben werden.\n\nBitte schließe andere Instanzen von BUDDY oder starte den Computer neu.`
        );
        app.quit();
        return;
    }

    console.log('🚀 Starting embedded Next.js server...');
    
    const serverPath = path.join(process.resourcesPath, 'standalone', 'server.js');
    
    if (!fs.existsSync(serverPath)) {
        console.error('❌ Server file not found:', serverPath);
        dialog.showErrorBox(
            'BUDDY - Server nicht gefunden',
            'Die Server-Datei konnte nicht gefunden werden. Bitte installiere BUDDY neu.'
        );
        app.quit();
        return;
    }

    return new Promise((resolve, reject) => {
        const env = {
            ...process.env,
            PORT: PORT.toString(),
            NODE_ENV: 'production',
            ELECTRON_RUN_AS_NODE: '1',
        };

        serverProcess = spawn(process.execPath, [serverPath], {
            env,
            cwd: path.join(process.resourcesPath, 'standalone'),
            stdio: ['pipe', 'pipe', 'pipe'],
        });

        serverProcess.stdout?.on('data', (data) => {
            console.log(`[Server] ${data}`);
            if (data.toString().includes('Ready') || data.toString().includes('started')) {
                resolve();
            }
        });

        serverProcess.stderr?.on('data', (data) => {
            const errorMsg = data.toString();
            console.error(`[Server Error] ${errorMsg}`);
            
            if (errorMsg.includes('EADDRINUSE')) {
                dialog.showErrorBox(
                    'BUDDY - Server-Fehler',
                    `Der Server konnte nicht gestartet werden (Port ${PORT} belegt).\n\nBitte schließe andere Instanzen von BUDDY.`
                );
                app.quit();
            }
        });

        serverProcess.on('error', (error) => {
            console.error('Failed to start server:', error);
            reject(error);
        });

        // Timeout: Assume ready after 3 seconds
        setTimeout(resolve, 3000);
    });
}

// ============================================
// WINDOW CREATION (FIXED - NO TRANSPARENCY!)
// ============================================
function createWindow() {
    const preloadPath = path.join(__dirname, 'preload.js');
    console.log('🔧 __dirname:', __dirname);
    console.log('🔧 Preload path:', preloadPath);
    console.log('🔧 Preload exists:', fs.existsSync(preloadPath));
    
    // =========================================
    // WICHTIG: KEIN transparent: true!
    // Das verursacht das durchsichtige Fenster!
    // =========================================
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 1000,
        minHeight: 600,
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            nodeIntegration: false,
        },
        // FIXED: Opakes Fenster mit dunklem Hintergrund
        frame: false,
        transparent: false,  // ← GEÄNDERT von true!
        backgroundColor: '#0a0a0f',  // ← Dunkler Hintergrund (Jarvis Theme)
        hasShadow: true,
        titleBarStyle: 'hidden',
        // macOS-spezifisch
        vibrancy: undefined,  // Keine Vibrancy
        visualEffectState: undefined,
    });

    const startUrl = `http://localhost:${PORT}`;
    console.log('🌐 Loading URL:', startUrl);

    mainWindow.loadURL(startUrl);

    // DevTools nur in Development
    if (isDev) {
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    }

    mainWindow.on('closed', () => (mainWindow = null));
    
    // Fehler beim Laden abfangen
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
        console.error('❌ Failed to load:', errorCode, errorDescription);
        if (errorCode === -102 || errorCode === -106) {
            // Connection refused - Server nicht bereit
            console.log('⏳ Retrying in 1 second...');
            setTimeout(() => {
                mainWindow?.loadURL(startUrl);
            }, 1000);
        }
    });
}

// ============================================
// GLOBAL SHORTCUTS
// ============================================
function registerGlobalShortcuts() {
    const shortcuts = [
        'CommandOrControl+Shift+Space',
        'CommandOrControl+Shift+R',
    ];
    
    for (const shortcut of shortcuts) {
        try {
            const registered = globalShortcut.register(shortcut, () => {
                console.log(`\n🎤 HOTKEY PRESSED: ${shortcut}`);
                
                if (mainWindow) {
                    if (mainWindow.isMinimized()) {
                        mainWindow.restore();
                    }
                    mainWindow.focus();
                    mainWindow.webContents.send('toggle-recording');
                    console.log('✅ Event sent to renderer!\n');
                }
            });

            if (registered) {
                console.log(`✅ Shortcut registered: ${shortcut}`);
            } else {
                console.log(`⚠️ Could not register: ${shortcut}`);
            }
        } catch (error) {
            console.log(`❌ Error registering ${shortcut}:`, error);
        }
    }
    
    console.log('\n💡 Hotkeys: Cmd+Shift+Space OR Cmd+Shift+R\n');
}

// ============================================
// APP LIFECYCLE
// ============================================
app.whenReady().then(async () => {
    if (!gotTheLock) return;
    
    try {
        // Request microphone permission first (macOS)
        const micAllowed = await requestMicrophonePermission();
        if (!micAllowed) {
            console.log('⚠️ Microphone access denied - voice features may not work');
        }
        
        await startServer();
        createWindow();
        registerGlobalShortcuts();
    } catch (error) {
        console.error('Failed to start app:', error);
        dialog.showErrorBox(
            'BUDDY - Startfehler',
            `Die Anwendung konnte nicht gestartet werden:\n\n${error}`
        );
        app.quit();
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    
    if (serverProcess) {
        console.log('🛑 Stopping embedded server...');
        serverProcess.kill();
        serverProcess = null;
    }
});

// ============================================
// IPC HANDLERS
// ============================================
ipcMain.handle('window-minimize', () => mainWindow?.minimize());
ipcMain.handle('window-maximize', () => {
    if (mainWindow?.isMaximized()) {
        mainWindow.unmaximize();
    } else {
        mainWindow?.maximize();
    }
});
ipcMain.handle('window-close', () => mainWindow?.close());

// App-Info für Renderer
ipcMain.handle('get-app-info', () => ({
    version: app.getVersion(),
    platform: process.platform,
    isDev: isDev,
}));
