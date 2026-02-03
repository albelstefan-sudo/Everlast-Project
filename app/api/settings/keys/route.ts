// =============================================================================
// API: /api/settings/keys
// Verwaltet API Keys (laden, speichern, löschen)
// =============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { 
  loadSettings, 
  saveSettings, 
  getApiKey, 
  setApiKey, 
  deleteApiKey,
  checkApiKeys,
  getModel,
  setModel 
} from '@/lib/api-keys';

// GET: Check which keys are set and which models are selected
export async function GET() {
  try {
    const status = checkApiKeys();
    const settings = loadSettings();
    
    return NextResponse.json({ 
      status, 
      models: settings.models 
    });
  } catch (error) {
    console.error('GET /api/settings/keys error:', error);
    return NextResponse.json(
      { error: 'Fehler beim Laden der Settings' },
      { status: 500 }
    );
  }
}

// POST: Save a new key or model
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, value, type = 'key' } = body;
    
    if (!key || !value) {
      return NextResponse.json(
        { error: 'Key und Value sind erforderlich' },
        { status: 400 }
      );
    }
    
    let success = false;
    
    if (type === 'model') {
      // Model speichern
      const provider = key.replace('_MODEL', '').toLowerCase() as 'openai' | 'anthropic' | 'google';
      success = setModel(provider, value);
    } else {
      // API Key speichern
      const provider = key.replace('_API_KEY', '').toLowerCase() as 'openai' | 'anthropic' | 'google';
      success = setApiKey(provider, value);
    }
    
    if (success) {
      console.log(`✅ Settings saved: ${key} = ${key.includes('API_KEY') ? '***' : value}`);
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { error: 'Fehler beim Speichern' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('POST /api/settings/keys error:', error);
    return NextResponse.json(
      { error: 'Server-Fehler' },
      { status: 500 }
    );
  }
}

// DELETE: Remove a key
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { key } = body;
    
    if (!key) {
      return NextResponse.json(
        { error: 'Key ist erforderlich' },
        { status: 400 }
      );
    }
    
    const provider = key.replace('_API_KEY', '').toLowerCase() as 'openai' | 'anthropic' | 'google';
    const success = deleteApiKey(provider);
    
    if (success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { error: 'Fehler beim Löschen' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('DELETE /api/settings/keys error:', error);
    return NextResponse.json(
      { error: 'Server-Fehler' },
      { status: 500 }
    );
  }
}
