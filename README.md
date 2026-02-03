# 🤖 B.U.D.D.Y. - Brainy Utility for Dictation & Data Yield

> Ein intelligenter Voice-to-Text Desktop-Assistent mit KI-gestützter Textverarbeitung

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- **🎤 Sprachaufnahme** - Nimmt Sprache über das Mikrofon auf
- **📝 Transkription** - Wandelt Sprache in Text um (OpenAI Whisper)
- **🧠 KI-Anreicherung** - Verbessert und formatiert Text intelligent (Claude)
- **📧 Mehrere Output-Typen** - Email, Notiz, Todo, Freitext
- **🔄 Übersetzung** - Automatische Übersetzung ins Englische
- **💾 Lokale Speicherung** - Alle Einträge in lokaler Vektordatenbank
- **🔍 Semantische Suche** - Durchsuche alle gespeicherten Einträge
- **📊 Statistiken** - Übersicht über Nutzung und gespeicherte Daten
- **⌨️ Globale Hotkeys** - Cmd+Shift+Space zum Aktivieren

## 🛠️ Tech Stack

| Komponente | Technologie |
|------------|-------------|
| Framework | Next.js 14 |
| Desktop Runtime | Electron 28 |
| UI | React + Tailwind CSS |
| Spracherkennung | OpenAI Whisper API |
| KI-Verarbeitung | Claude (Anthropic) |
| Datenbank | LanceDB (lokal) |
| State Management | Zustand |
| Animationen | Framer Motion |

## 🚀 Installation

### Option 1: Fertige App herunterladen

Lade die neueste Version von den [Releases](../../releases) herunter:
- **macOS (Apple Silicon)**: `BUDDY-1.0.0-arm64.dmg`
- **macOS (Intel)**: `BUDDY-1.0.0.dmg`
- **Windows**: `BUDDY Setup 1.0.0.exe`

### Option 2: Selbst bauen

**Voraussetzungen:**
- Node.js 18+
- npm oder yarn
- Git

```bash
# Repository klonen
git clone https://github.com/yourusername/buddy-voice-assistant.git
cd buddy-voice-assistant

# Dependencies installieren
npm install

# Für Development (Web-Version)
npm run dev

# Für Electron Development
npm run electron:dev

# Production Build
npm run electron:build
```

## ⚙️ Konfiguration

### API Keys einrichten

BUDDY benötigt API Keys von OpenAI und Anthropic. Diese werden **sicher lokal** gespeichert.

1. Starte die App
2. Klicke auf ⚙️ (Einstellungen)
3. Gib deine API Keys ein:
   - **OpenAI API Key** - Für Whisper (Spracherkennung)
   - **Anthropic API Key** - Für Claude (Textverarbeitung)

Die Keys werden gespeichert in:
- **macOS**: `~/Library/Application Support/BUDDY/settings.json`
- **Windows**: `%APPDATA%/BUDDY/settings.json`

### API Keys erhalten

- **OpenAI**: [platform.openai.com](https://platform.openai.com/api-keys)
- **Anthropic**: [console.anthropic.com](https://console.anthropic.com/)

## 📖 Verwendung

1. **App starten** - BUDDY öffnet sich mit dem Avatar
2. **Aufnahme starten** - Klicke auf das Mikrofon oder drücke `Cmd+Shift+Space`
3. **Sprechen** - Sage was du aufnehmen möchtest
4. **Aufnahme beenden** - Klicke erneut auf das Mikrofon
5. **Output wählen** - Wähle Email, Notiz, Todo oder Freitext
6. **Speichern** - Der Text wird automatisch gespeichert

### Globale Hotkeys

| Hotkey | Funktion |
|--------|----------|
| `Cmd+Shift+Space` | Aufnahme starten/stoppen |
| `Cmd+Shift+R` | Aufnahme starten/stoppen (Alternative) |

## 📁 Projektstruktur

```
buddy-voice-assistant/
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   │   ├── transcribe/    # Whisper API
│   │   ├── chat/          # Claude API
│   │   ├── entries/       # Datenbankoperationen
│   │   └── settings/      # API Key Management
│   ├── layout.tsx
│   └── page.tsx
├── components/            # React Komponenten
│   ├── Avatar/           # Animierter BUDDY Avatar
│   ├── VoiceInput/       # Sprachaufnahme
│   ├── Output/           # Textausgabe
│   ├── Settings/         # Einstellungen
│   └── Sidebar/          # Navigation
├── electron/             # Electron Main Process
│   ├── main.ts          # Hauptprozess
│   └── preload.ts       # Preload Script
├── lib/                  # Shared Logic
│   ├── api-keys.ts      # API Key Management
│   ├── db/              # LanceDB Integration
│   └── services.ts      # Service Layer
└── public/              # Static Assets
```

## 🔒 Sicherheit

- **API Keys** werden nur lokal gespeichert, niemals im Code
- **Keine Cloud-Synchronisation** - Alle Daten bleiben auf deinem Gerät
- **Sichere IPC** - Kommunikation zwischen Prozessen ist isoliert
- **Context Isolation** - Frontend hat keinen direkten Node.js Zugriff

## 🐛 Bekannte Probleme & Lösungen

### Mikrofon funktioniert nicht
- macOS: Überprüfe Systemeinstellungen → Datenschutz → Mikrofon
- Windows: Überprüfe Datenschutzeinstellungen → Mikrofon

### "API Key fehlt" Fehler
- Öffne Einstellungen und gib deine API Keys ein
- Überprüfe ob die Keys gültig sind

### App startet nicht
- Überprüfe ob Port 3456 frei ist (Production) oder Port 3000 (Development)
- Schließe andere BUDDY-Instanzen

## 🏗️ Entwickelt für

**Everlast AI Challenge 2025**

Deadline: 04.02.2025, 23:59 Uhr

## 📄 Lizenz

MIT License - siehe [LICENSE](LICENSE)

---

Made with ❤️ by Stefan
