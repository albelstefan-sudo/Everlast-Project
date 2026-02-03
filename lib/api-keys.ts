// =============================================================================
// B.U.D.D.Y. - API Key Management (Production-Ready)
// Lädt API Keys aus settings.json - funktioniert in Dev UND Electron
// =============================================================================

import fs from 'fs';
import path from 'path';
import os from 'os';

// ============================================
// PFAD-ERMITTLUNG (Electron-kompatibel!)
// ============================================
function getDataDirectory(): string {
  // In Production: User's Application Data Folder
  // Auf Mac: ~/Library/Application Support/BUDDY
  // Auf Windows: %APPDATA%/BUDDY
  // Auf Linux: ~/.config/BUDDY
  
  const appName = 'BUDDY';
  
  // Zuerst prüfen ob wir in Electron sind
  const isElectron = process.versions && process.versions.electron;
  
  if (isElectron || process.env.NODE_ENV === 'production') {
    // Production: User Data Folder
    let userDataPath: string;
    
    switch (process.platform) {
      case 'darwin':
        userDataPath = path.join(os.homedir(), 'Library', 'Application Support', appName);
        break;
      case 'win32':
        userDataPath = path.join(process.env.APPDATA || os.homedir(), appName);
        break;
      default:
        userDataPath = path.join(os.homedir(), '.config', appName);
    }
    
    // Ordner erstellen falls nicht vorhanden
    if (!fs.existsSync(userDataPath)) {
      try {
        fs.mkdirSync(userDataPath, { recursive: true });
        console.log('📁 Created data directory:', userDataPath);
      } catch (e) {
        console.error('Could not create data directory:', e);
      }
    }
    
    return userDataPath;
  }
  
  // Development: Lokaler data Ordner
  const devPath = path.join(process.cwd(), 'data');
  if (!fs.existsSync(devPath)) {
    try {
      fs.mkdirSync(devPath, { recursive: true });
    } catch (e) {
      console.error('Could not create dev data directory:', e);
    }
  }
  
  return devPath;
}

function getSettingsPath(): string {
  return path.join(getDataDirectory(), 'settings.json');
}

// ============================================
// TYPES
// ============================================
export interface ApiKeys {
  openai?: string;
  anthropic?: string;
  google?: string;
}

export interface AppSettings {
  apiKeys: ApiKeys;
  models: {
    openai: string;
    anthropic: string;
    google: string;
  };
}

const DEFAULT_SETTINGS: AppSettings = {
  apiKeys: {},
  models: {
    openai: 'whisper-1',
    anthropic: 'claude-3-haiku-20240307',
    google: 'gemini-2.0-flash',
  },
};

// ============================================
// SETTINGS CRUD
// ============================================

/**
 * Settings laden
 */
export function loadSettings(): AppSettings {
  const settingsPath = getSettingsPath();
  
  try {
    if (fs.existsSync(settingsPath)) {
      const content = fs.readFileSync(settingsPath, 'utf-8');
      const settings = JSON.parse(content);
      console.log('📁 Settings loaded from:', settingsPath);
      return { ...DEFAULT_SETTINGS, ...settings };
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
  
  console.log('📁 Using default settings (no settings.json found)');
  return DEFAULT_SETTINGS;
}

/**
 * Settings speichern
 */
export function saveSettings(settings: AppSettings): boolean {
  const settingsPath = getSettingsPath();
  
  try {
    // Sicherstellen dass Ordner existiert
    const dir = path.dirname(settingsPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
    console.log('💾 Settings saved to:', settingsPath);
    return true;
  } catch (error) {
    console.error('Error saving settings:', error);
    return false;
  }
}

// ============================================
// API KEY MANAGEMENT
// ============================================

/**
 * API Key holen (aus Settings oder .env als Fallback)
 */
export function getApiKey(provider: 'openai' | 'anthropic' | 'google'): string | undefined {
  // 1. Aus gespeicherten Settings laden
  const settings = loadSettings();
  if (settings.apiKeys[provider]) {
    console.log(`🔑 Using ${provider} API key from settings`);
    return settings.apiKeys[provider];
  }
  
  // 2. Aus Environment Variables (Fallback für Development)
  const envKeys: Record<string, string> = {
    openai: 'OPENAI_API_KEY',
    anthropic: 'ANTHROPIC_API_KEY',
    google: 'GOOGLE_API_KEY',
  };
  
  const envKey = process.env[envKeys[provider]];
  if (envKey) {
    console.log(`🔑 Using ${provider} API key from environment`);
    return envKey;
  }
  
  console.log(`⚠️ No ${provider} API key found!`);
  return undefined;
}

/**
 * API Key setzen
 */
export function setApiKey(provider: 'openai' | 'anthropic' | 'google', key: string): boolean {
  const settings = loadSettings();
  settings.apiKeys[provider] = key;
  const success = saveSettings(settings);
  if (success) {
    console.log(`✅ ${provider} API key saved`);
  }
  return success;
}

/**
 * API Key löschen
 */
export function deleteApiKey(provider: 'openai' | 'anthropic' | 'google'): boolean {
  const settings = loadSettings();
  delete settings.apiKeys[provider];
  return saveSettings(settings);
}

/**
 * Prüfen ob alle benötigten Keys gesetzt sind
 */
export function checkApiKeys(): { openai: boolean; anthropic: boolean; google: boolean } {
  return {
    openai: !!getApiKey('openai'),
    anthropic: !!getApiKey('anthropic'),
    google: !!getApiKey('google'),
  };
}

// ============================================
// MODEL MANAGEMENT
// ============================================

/**
 * Model für Provider holen
 */
export function getModel(provider: 'openai' | 'anthropic' | 'google'): string {
  const settings = loadSettings();
  return settings.models[provider] || DEFAULT_SETTINGS.models[provider];
}

/**
 * Model setzen
 */
export function setModel(provider: 'openai' | 'anthropic' | 'google', model: string): boolean {
  const settings = loadSettings();
  settings.models[provider] = model;
  return saveSettings(settings);
}

// ============================================
// HELPER
// ============================================

/**
 * Pfad zum Data Directory zurückgeben (für LanceDB etc.)
 */
export function getAppDataPath(): string {
  return getDataDirectory();
}
