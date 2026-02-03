// =============================================================================
// B.U.D.D.Y. - OpenAI Embeddings (Updated for Settings System)
// =============================================================================

import OpenAI from 'openai';
import { getApiKey } from '@/lib/api-keys';

// OpenAI Client (wird bei jedem Aufruf neu erstellt um aktuelle Keys zu nutzen)
let cachedClient: OpenAI | null = null;
let cachedApiKey: string | null = null;

/**
 * OpenAI Client holen (mit aktuellem API Key aus Settings)
 */
function getOpenAI(): OpenAI {
  const apiKey = getApiKey('openai');
  
  if (!apiKey) {
    throw new Error('OpenAI API Key fehlt! Bitte in den Einstellungen eingeben.');
  }
  
  // Neuen Client erstellen wenn Key sich geändert hat
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new OpenAI({ apiKey });
    cachedApiKey = apiKey;
    console.log('🔑 OpenAI client initialized with key from settings');
  }
  
  return cachedClient;
}

/**
 * Embedding für einen Text generieren
 * Verwendet text-embedding-3-small (1536 Dimensionen, günstig & schnell)
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const client = getOpenAI();
    
    const response = await client.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    
    console.log('✅ Embedding generiert für', text.length, 'Zeichen');
    return response.data[0].embedding;
  } catch (error: any) {
    console.error('❌ Embedding-Fehler:', error?.message || error);
    throw error;
  }
}

/**
 * Embeddings für mehrere Texte generieren (Batch)
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  
  try {
    const client = getOpenAI();
    
    const response = await client.embeddings.create({
      model: 'text-embedding-3-small',
      input: texts,
    });
    
    console.log('✅ Batch Embeddings generiert für', texts.length, 'Texte');
    return response.data.map(d => d.embedding);
  } catch (error: any) {
    console.error('❌ Batch Embedding-Fehler:', error?.message || error);
    throw error;
  }
}

// Dimensionen des Embedding-Modells
export const EMBEDDING_DIMENSIONS = 1536;
