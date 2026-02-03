// =============================================================================
// B.U.D.D.Y. - LanceDB Verbindung (Production-Ready)
// =============================================================================
// WICHTIG: Diese Datei nur serverseitig nutzen (API Routes)!

import * as lancedb from '@lancedb/lancedb';
import path from 'path';
import fs from 'fs';
import os from 'os';

// Datenbank-Instanz (Singleton)
let db: lancedb.Connection | null = null;
let currentDbPath: string | null = null;

/**
 * Data Directory ermitteln (gleich wie api-keys.ts!)
 */
function getDataDirectory(): string {
  const appName = 'BUDDY';
  const isElectron = process.versions && process.versions.electron;
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isElectron || isProduction) {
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

/**
 * Pfad zur lokalen Datenbank
 */
function getDbPath(): string {
  return path.join(getDataDirectory(), 'buddy.lance');
}

/**
 * Verbindung zur LanceDB herstellen
 */
export async function getDatabase(): Promise<lancedb.Connection> {
  const dbPath = getDbPath();
  
  // Reconnect wenn Pfad sich geändert hat
  if (db && currentDbPath !== dbPath) {
    console.log('🔄 DB Pfad geändert, reconnecting...');
    db = null;
  }
  
  if (!db) {
    console.log('🗄️ Verbinde mit LanceDB...');
    console.log('📁 DB Pfad:', dbPath);
    
    // Stelle sicher, dass das Verzeichnis existiert
    const dataDir = getDataDirectory();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    db = await lancedb.connect(dbPath);
    currentDbPath = dbPath;
    console.log('✅ LanceDB verbunden:', dbPath);
  }
  return db;
}

/**
 * Tabelle holen oder erstellen
 */
export async function getOrCreateTable<T extends Record<string, unknown>>(
  tableName: string,
  sampleData?: T[]
): Promise<lancedb.Table> {
  const database = await getDatabase();
  
  const tableNames = await database.tableNames();
  
  if (tableNames.includes(tableName)) {
    console.log(`📋 Tabelle "${tableName}" geladen`);
    return database.openTable(tableName);
  }
  
  if (!sampleData || sampleData.length === 0) {
    throw new Error(`Tabelle "${tableName}" existiert nicht und keine Beispieldaten gegeben`);
  }
  
  console.log(`✨ Erstelle Tabelle "${tableName}"...`);
  return database.createTable(tableName, sampleData);
}

/**
 * Prüfen ob Tabelle existiert
 */
export async function tableExists(tableName: string): Promise<boolean> {
  const database = await getDatabase();
  const tableNames = await database.tableNames();
  return tableNames.includes(tableName);
}

/**
 * Datenbank schließen (für Cleanup)
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    db = null;
    currentDbPath = null;
    console.log('🔒 LanceDB Verbindung geschlossen');
  }
}

/**
 * Data Directory Pfad zurückgeben (für Debug)
 */
export function getDataPath(): string {
  return getDataDirectory();
}
