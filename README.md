# Wispe™ — Hyperreal Voice Agent Framework

> 🎙️ Voice-Notizen • 🧠 Obsidian-Sync • 🤖 KI-Copilot • ✦ 8K Hyperreal UI

![DkZ Design](https://img.shields.io/badge/DkZ™-Hyperreal_v2.0-fa1e4e?style=for-the-badge)
![Electron](https://img.shields.io/badge/Electron-33+-47848f?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

## ✨ Features

### 🎙️ Voice Agent
- **Aufnahme** mit einem Klick (Mic-Button / Space)
- **Nanobot Auto-Classifier** — Kategorisiert automatisch: Notiz, Idee, Meeting, Archiv
- **QR Mobile Sync** — Handy als Mikrofon verwenden
- **Bluetooth bevorzugt** — Headset wird automatisch erkannt

### 🧠 Obsidian Integration
- **Auto-Export** — Transkripte → `.md` Dateien im Vault
- **YAML Frontmatter** — Datum, Kategorie, Speaker, Tags
- **Wikilinks** — `[[Verknüpfungen]]` automatisch
- **Daily Notes** — Optional in Tagesnotiz anhängen
- **Ordner-Mapping**: `01_Notizen/`, `02_Ideen/`, `03_Meetings/`, `04_Archiv/`

### 🤖 Copilot
- **Multi-Provider** — Groq (Free), OpenRouter, OpenAI, Anthropic
- **Slash-Commands**: `/zusammenfassung`, `/todos`, `/meeting`, `/tags`
- **Inline-Suggestions** — Echtzeit KI-Vorschläge bei Meeting

### ✦ Hyperreal UI
- **8K Partikel-Canvas** — Maus-interaktive Partikel mit Glow
- **Hexagon-Waben** — Matrix-Hintergrund mit Tiefeneffekt
- **Nanobot-Schrift** — Disperse/Reconstruct bei Mouse-Over
- **Standby-Modus** — Marquee nach 6s Inaktivität
- **Explosion-Konfetti** — Button-Effekt
- **Glassmorphism** — backdrop-filter: blur(20px)
- **DkZ™ Design System** — Crimson (#FA1E4E) auf Charcoal (#040406)

### ⚙️ Setup Panel (12 Sektionen)
Supabase • OpenManus • Assistant • ONTHERUN™ • Google Auth • Obsidian • Copilot • API Gallery • MCP Store • Docker Tools • LLM Kosten-Rechner • Quellen

---

## 🚀 Quick Start

```bash
# Repository klonen
git clone https://github.com/777/wispe.git
cd wispe

# Dependencies installieren
npm install

# Entwicklung
npm run dev

# EXE bauen (Windows Portable)
npm run build
```

---

## 📁 Projektstruktur

```
wispe/
├── main.js              ← Electron Main Process
├── preload.js           ← Node.js Bridge (Obsidian FS)
├── package.json         ← Config + Build
├── src/
│   ├── index.html       ← Wispe UI
│   ├── css/             ← 10 CSS Module
│   │   ├── variables.css
│   │   ├── hyperreal.css   ← 8K Animations
│   │   └── ...
│   └── js/
│       ├── app.js       ← Init
│       └── modules/     ← 10 JS Module
│           ├── hyperreal.js
│           ├── obsidian.js
│           ├── copilot.js
│           └── ...
└── .github/workflows/
    └── build.yml        ← Auto-Build + Release
```

---

## ⌨️ Shortcuts

| Key | Aktion |
|:----|:-------|
| `Space` | Aufnahme Start/Stop |
| `ESC` | Console öffnen/schließen |
| `1-4` | Kategorie wechseln |

---

## 🔧 Tech Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript ES6+
- **Desktop:** Electron 33+
- **Design:** DkZ™ Design System v2
- **Fonts:** Inter + JetBrains Mono (Google Fonts)
- **Build:** electron-builder (Windows Portable EXE)

---

## 📄 License

MIT © 2026 [DEVKiTZ™](https://devkitz.eu)
