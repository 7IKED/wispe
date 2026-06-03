/* ═══════════════════════════════════════════════ */
/* WISPE™ — Console Bar (ESC) + OpenCode + Agents  */
/* ═══════════════════════════════════════════════ */

const ConsoleBar = (() => {
    let isOpen = false;
    let activeAgent = 'pi'; // Default Agent
    let _cmdLock = false; // Debounce-Schutz gegen Mehrfach-Ausführung
    const DEBOUNCE_MS = 400;

    // ═══ AGENTEN DEFINITIONEN ═══
    const AGENTS = {
        pi: {
            name: 'Pi Agent',
            icon: '🔴',
            role: 'Executor',
            desc: 'Testing, Code, Prompts, Browser',
            color: '#fa1e4e',
            slash: ['/guide','/dashboard','/brain','/stitch','/wiki','/status','/prompt','/agents','/skills','/audit']
        },
        opus: {
            name: 'Opus 4.6',
            icon: '🔵',
            role: 'Thinker',
            desc: 'Architektur, Deep Thinking, Planning',
            color: '#3b82f6',
            slash: ['/plan','/review','/architecture','/refactor','/deep-think']
        },
        gemini: {
            name: 'Gemini Pro',
            icon: '🟢',
            role: 'Research',
            desc: 'AutoResearch, Social Search, NLM',
            color: '#00ff88',
            slash: ['/research','/social','/youtube','/reddit','/nlm','/ingest']
        }
    };

    const COMMANDS = {
        help: () => [
            { type: 'accent', text: '── Wispe™ Befehle ──' },
            { type: 'system', text: 'help          — Diese Hilfe anzeigen' },
            { type: 'system', text: 'status        — System-Status' },
            { type: 'system', text: 'clear         — Terminal leeren' },
            { type: 'system', text: 'record        — Aufnahme starten/stoppen' },
            { type: 'system', text: 'opencode      — OpenCode starten' },
            { type: 'system', text: 'agent [name]  — Agent wechseln (pi/opus/gemini)' },
            { type: 'system', text: 'agents        — Alle Agenten anzeigen' },
            { type: 'accent', text: '── KI & Tools ──' },
            { type: 'system', text: 'model [name]  — LLM wechseln (gemini/llama/hf-llama/nim-llama/webui/...)' },
            { type: 'system', text: 'models        — Verfügbare Modelle anzeigen' },
            { type: 'system', text: 'superpower    — Anti-RAG Superpower Check' },
            { type: 'system', text: 'swarm [topic] — OpenSwarm Content erstellen' },
            { type: 'system', text: 'graphify      — Graph-Ansicht (LLMs + Obsidian)' },
            { type: 'system', text: 'copilot [msg] — Copilot Frage stellen' },
            { type: 'system', text: 'obsidian      — Vault Status prüfen' },
            { type: 'accent', text: '── Research Modi ──' },
            { type: 'system', text: 'fast [frage]  — Schnellantwort + Internet (Gemini Flash)' },
            { type: 'system', text: 'think [frage] — Deep Think Reasoning (Gemini Pro)' },
            { type: 'system', text: 'fakecheck [x] — Faktencheck mit Quellenvergleich' },
            { type: 'accent', text: '── Persistenz & Wiki ──' },
            { type: 'system', text: 'history       — Gespeicherte Chat-Sessions anzeigen' },
            { type: 'system', text: 'export        — Aktuellen Chat als .md exportieren' },
            { type: 'system', text: 'note [text]   — Notiz extrahieren → Obsidian raw/' },
            { type: 'system', text: 'brain         — Knowledge Brain View öffnen' },
            { type: 'accent', text: '── System ──' },
            { type: 'system', text: 'devices       — Audio-Geräte anzeigen' },
            { type: 'system', text: 'sync          — Mobile QR-Code anzeigen' },
            { type: 'system', text: 'setup         — Setup Panel öffnen' },
            { type: 'system', text: 'rules         — Wispe-Regeln anzeigen' },
            { type: 'system', text: 'nanobot       — Nanobot Status' },
            { type: 'system', text: 'version       — Version anzeigen' },
        ],
        status: () => [
            { type: 'accent', text: '── System Status ──' },
            { type: 'success', text: `Mic: ${typeof MicEngine !== 'undefined' && MicEngine.isRecording ? 'Recording' : 'Standby'}` },
            { type: 'system', text: `Agent: ${AGENTS[activeAgent].icon} ${AGENTS[activeAgent].name} (${AGENTS[activeAgent].role})` },
            { type: 'system', text: `Nanobot: ${document.getElementById('nanobotToggle')?.checked ? 'Aktiv' : 'Standby'}` },
            { type: 'system', text: `Copilot: ${typeof WispeCopilot !== 'undefined' ? (WispeCopilot.getConfig().apiKey ? '🟢 Bereit' : '🟡 Kein Key') : '🔴 Offline'}` },
            { type: 'system', text: `Obsidian: ${typeof ObsidianBridge !== 'undefined' ? (ObsidianBridge.getConfig().vaultPath ? '🟢 ' + ObsidianBridge.getConfig().vaultPath : '🟡 Nicht konfiguriert') : '🔴 Offline'}` },
            { type: 'system', text: `Electron: ${window.wispePlatform?.isElectron ? '🟢 Desktop' : '🌐 Browser'}` },
        ],
        clear: () => {
            const output = document.getElementById('terminalOutput');
            if (output) output.innerHTML = '';
            return [];
        },
        record: () => {
            document.getElementById('micBtn')?.click();
            return [{ type: 'success', text: 'Toggle Recording...' }];
        },
        devices: () => {
            if (typeof DeviceManager !== 'undefined') DeviceManager.show();
            return [{ type: 'system', text: 'Geräte-Dialog geöffnet.' }];
        },
        sync: () => {
            if (typeof QRSync !== 'undefined') QRSync.show();
            return [{ type: 'system', text: 'QR-Code Modal geöffnet.' }];
        },
        setup: () => {
            if (typeof SetupPanel !== 'undefined') SetupPanel.show();
            return [{ type: 'system', text: 'Setup Panel geöffnet.' }];
        },
        rules: () => {
            document.getElementById('rulesPanel')?.classList.remove('hidden');
            return [{ type: 'system', text: 'Wispe-Regeln geöffnet.' }];
        },
        nanobot: () => [
            { type: 'accent', text: '── Nanobot™ ──' },
            { type: 'system', text: 'Kategorien: Notiz, Idee, Meeting, Lead, Archiv' },
            { type: 'system', text: 'Klassifikation: Keyword-basiert + Längenanalyse' },
            { type: 'system', text: 'Meeting-Modus: Kein 5-Sek-Split, bleibt ein Block' },
        ],
        opencode: () => {
            _launchOpenCode();
            return [
                { type: 'success', text: '🚀 OpenCode wird gestartet...' },
                { type: 'system', text: `Agent: ${AGENTS[activeAgent].icon} ${AGENTS[activeAgent].name}` },
                { type: 'system', text: 'Pfad: C:\\DEVKiTZ\\opencode-cli\\opencode.exe' },
            ];
        },
        agents: () => {
            const lines = [{ type: 'accent', text: '── Verfügbare Agenten ──' }];
            for (const [key, a] of Object.entries(AGENTS)) {
                const marker = key === activeAgent ? ' ◄ AKTIV' : '';
                lines.push({ type: key === activeAgent ? 'success' : 'system',
                    text: `${a.icon} ${a.name} — ${a.role}${marker}` });
                lines.push({ type: 'system', text: `   ${a.desc}` });
            }
            lines.push({ type: 'system', text: 'Wechsel: agent pi | agent opus | agent gemini' });
            return lines;
        },
        obsidian: () => {
            if (typeof ObsidianBridge === 'undefined') return [{ type: 'error', text: 'ObsidianBridge nicht geladen.' }];
            const cfg = ObsidianBridge.getConfig();
            return [
                { type: 'accent', text: '── Obsidian Vault ──' },
                { type: cfg.vaultPath ? 'success' : 'error', text: `Pfad: ${cfg.vaultPath || 'Nicht gesetzt'}` },
                { type: 'system', text: `Auto-Export: ${cfg.autoExport ? '✅' : '❌'}` },
                { type: 'system', text: `Frontmatter: ${cfg.addFrontmatter ? '✅' : '❌'}` },
                { type: 'system', text: `Wikilinks: ${cfg.addWikilinks ? '✅' : '❌'}` },
                { type: 'system', text: `Daily Notes: ${cfg.dailyNotesIntegration ? '✅' : '❌'}` },
            ];
        },
        version: () => [
            { type: 'accent', text: `Wispe™ Hyperreal Voice Agent v${window.wispePlatform?.version || '2.1.0'}` },
            { type: 'system', text: 'DkZ™ Design System v2 · Hyperreal UI' },
            { type: 'system', text: `Build: 2026-05-10 · Agent: ${AGENTS[activeAgent].icon} ${AGENTS[activeAgent].name}` },
        ],
        // ═══ NEUE BEFEHLE v2.1 ═══
        models: () => {
            const MODELS = [
                { provider: 'Groq', models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'gemma2-9b-it', 'mixtral-8x7b-32768'], free: true },
                { provider: 'Gemini (Direct)', models: ['gemini-2.5-flash-preview-05-20', 'gemini-2.0-flash'], free: true },
                { provider: 'OpenRouter', models: ['google/gemini-2.0-flash-exp:free', 'deepseek/deepseek-chat', 'meta-llama/llama-3.3-70b', 'mistralai/mistral-large'], free: true },
                { provider: 'HuggingFace', models: ['Llama-3.3-70B-Instruct', 'Qwen2.5-72B-Instruct', 'Mistral-Nemo-Instruct'], free: true },
                { provider: 'NVIDIA NIM', models: ['llama-3.3-70b-instruct', 'mixtral-8x22b-instruct', 'nemotron-70b'], free: false },
                { provider: 'OpenAI', models: ['gpt-4o', 'gpt-4o-mini', 'o1-mini'], free: false },
                { provider: 'Anthropic', models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-latest'], free: false },
                { provider: 'Ollama', models: ['llama3.3', 'gemma2', 'phi4', 'qwen2.5'], free: true },
                { provider: 'WebUI (Lokal)', models: ['Jedes Modell via Open WebUI / LM Studio / text-gen-webui'], free: true },
                { provider: 'Cerebras', models: ['llama-3.3-70b'], free: true },
                { provider: 'Deepseek', models: ['deepseek-chat', 'deepseek-reasoner'], free: false },
            ];
            const current = typeof WispeCopilot !== 'undefined' ? WispeCopilot.getConfig().model : 'unbekannt';
            const lines = [
                { type: 'accent', text: `── LLM Modelle ── (Aktiv: ${current})` }
            ];
            MODELS.forEach(p => {
                lines.push({ type: 'system', text: `${p.free ? '🟢' : '🟡'} ${p.provider}: ${p.models.join(' · ')}` });
            });
            lines.push({ type: 'system', text: 'Wechsel: model [name]  z.B. model gpt-4o' });
            return lines;
        },
        graphify: () => {
            _showGraphify();
            return [
                { type: 'success', text: '🔮 Graphify View geöffnet' },
                { type: 'system', text: 'Zeigt: LLMs, Agenten, Obsidian Vault, Module' },
            ];
        },
        // ═══ PHASE 1: CHAT-PERSISTENZ ═══
        history: () => {
            if (typeof ChatPersistence === 'undefined') return [{ type: 'error', text: 'ChatPersistence nicht geladen.' }];
            const list = ChatPersistence.getHistory(15);
            if (list.length === 0) return [{ type: 'system', text: 'Keine Chat-Sessions gespeichert.' }];
            const lines = [{ type: 'accent', text: `── Chat-Verlauf (${list.length} Sessions) ──` }];
            list.forEach(s => {
                const date = new Date(s.date).toLocaleDateString('de-DE');
                lines.push({ type: 'system', text: `📄 ${date} · ${s.agent} · ${s.messageCount} Msgs · ${s.noteCount} Notes · ${s.researchCount} Research` });
            });
            return lines;
        },
        export: () => {
            if (typeof ChatPersistence === 'undefined') return [{ type: 'error', text: 'ChatPersistence nicht geladen.' }];
            const md = ChatPersistence.exportCurrentChat();
            if (!md) return [{ type: 'error', text: 'Keine aktive Session zum Exportieren.' }];
            // Download als .md
            const blob = new Blob([md], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `wispe-chat-${new Date().toISOString().split('T')[0]}.md`;
            a.click();
            URL.revokeObjectURL(url);
            return [{ type: 'success', text: '📥 Chat als .md exportiert!' }];
        },
    };

    // ═══ OPENCODE STARTEN ═══
    function _launchOpenCode() {
        if (window.wispeFS?.launchOpenCode) {
            window.wispeFS.launchOpenCode().then(result => {
                if (!result.success) {
                    const output = document.getElementById('terminalOutput');
                    appendLine(output, 'error', `OpenCode Fehler: ${result.error}`);
                }
            });
        } else {
            const output = document.getElementById('terminalOutput');
            appendLine(output, 'error', 'OpenCode nur in der Desktop-Version (EXE) verfügbar.');
        }
    }

    // ═══ PARAMETRISIERTE RESEARCH-BEFEHLE ═══
    async function _handleResearch(mode, query, output) {
        if (!query) {
            appendLine(output, 'error', `Nutzung: ${mode} [frage/thema]`);
            return;
        }

        const modeConfig = {
            fast: { icon: '⚡', label: 'Fast Research', prompt: `Beantworte kurz und präzise mit Quellenangaben: ${query}` },
            think: { icon: '🧠', label: 'Deep Think', prompt: `Analysiere gründlich, wäge Hypothesen ab, zeige Denkschritte: ${query}` },
            fakecheck: { icon: '🔍', label: 'Faktencheck', prompt: `Faktencheck: Prüfe folgende Aussage auf Richtigkeit, vergleiche mit mehreren Quellen, bewerte die Glaubwürdigkeit: ${query}` }
        };

        const cfg = modeConfig[mode];
        appendLine(output, 'system', `${cfg.icon} ${cfg.label}: "${query}"...`);

        if (typeof WispeCopilot !== 'undefined') {
            const reply = await WispeCopilot.chat(cfg.prompt);
            appendLine(output, 'accent', `── ${cfg.label} Ergebnis ──`);
            // Mehrzeilige Antwort
            reply.split('\n').forEach(line => {
                if (line.trim()) appendLine(output, 'system', line);
            });

            // Research persistieren
            if (typeof ChatPersistence !== 'undefined') {
                ChatPersistence.saveResearch(query, mode, reply);
                appendLine(output, 'success', `📄 Research als .md gespeichert (${mode}_${new Date().toISOString().split('T')[0]})`);
            }
        } else {
            appendLine(output, 'error', 'Copilot nicht verfügbar — API Key im Setup konfigurieren.');
        }
    }

    function _handleNote(text, output) {
        if (!text) {
            appendLine(output, 'error', 'Nutzung: note [text]');
            return;
        }
        if (typeof ChatPersistence !== 'undefined') {
            const note = ChatPersistence.extractNote(text, 'notiz', ['manuell']);
            appendLine(output, 'success', `📋 Notiz extrahiert → Obsidian raw/ (${note.id})`);
        } else {
            appendLine(output, 'error', 'ChatPersistence nicht geladen.');
        }
    }

    function _showBrainView() {
        // Fullscreen Brain View: Obsidian links + Graphify rechts + Chat unten
        const overlay = document.createElement('div');
        overlay.id = 'brainViewOverlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(4,4,6,0.97);display:grid;grid-template-columns:320px 1fr;grid-template-rows:1fr 180px;gap:0;backdrop-filter:blur(20px)';

        // ═══ LEFT: OBSIDIAN VAULT BROWSER ═══
        const vaultPanel = document.createElement('div');
        vaultPanel.style.cssText = 'grid-row:1/3;border-right:1px solid rgba(250,30,78,0.15);overflow-y:auto;padding:16px;background:rgba(10,10,16,0.6)';

        const vaultCfg = typeof ObsidianBridge !== 'undefined' ? ObsidianBridge.getConfig() : {};
        const chatHistory = typeof ChatPersistence !== 'undefined' ? ChatPersistence.getHistory(20) : [];
        let vaultHTML = '<div style="font-weight:800;color:#fa1e4e;font-size:14px;margin-bottom:12px;letter-spacing:1px">🧠 KNOWLEDGE BRAIN</div>';
        vaultHTML += '<div style="font-size:10px;color:var(--text-secondary);margin-bottom:16px">Obsidian · Graphify · Chat</div>';

        // Vault Status
        vaultHTML += `<div style="padding:10px;border-radius:10px;background:rgba(168,85,247,0.08);border:1px solid rgba(168,85,247,0.2);margin-bottom:12px">
            <div style="font-weight:700;color:#a855f7;font-size:11px">📂 Vault</div>
            <div style="font-size:10px;color:var(--text-secondary);margin-top:4px">${vaultCfg.vaultPath || 'Nicht konfiguriert'}</div>
        </div>`;

        // Ordner-Kategorien
        const folders = [
            { icon: '📋', name: '01_Notizen', color: '#3b82f6' },
            { icon: '💡', name: '02_Ideen', color: '#ffb800' },
            { icon: '🎙️', name: '03_Meetings', color: '#00ff88' },
            { icon: '📦', name: '04_Archiv', color: '#8a8a9a' },
            { icon: '📄', name: 'raw/', color: '#fa1e4e', badge: 'Notizen' }
        ];
        folders.forEach(f => {
            vaultHTML += `<div style="padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);margin-bottom:6px;cursor:pointer;display:flex;align-items:center;gap:8px;transition:background 0.2s" onmouseover="this.style.background='rgba(250,30,78,0.06)'" onmouseout="this.style.background='rgba(255,255,255,0.02)'">
                <span style="font-size:14px">${f.icon}</span>
                <span style="font-size:11px;color:${f.color};font-weight:600;flex:1">${f.name}</span>
                ${f.badge ? `<span style="font-size:9px;background:rgba(250,30,78,0.15);color:#fa1e4e;padding:2px 6px;border-radius:8px">${f.badge}</span>` : ''}
            </div>`;
        });

        // Recent Chat Sessions
        vaultHTML += '<div style="font-weight:700;color:var(--text-primary);font-size:11px;margin:16px 0 8px;letter-spacing:0.5px">💬 LETZTE SESSIONS</div>';
        if (chatHistory.length === 0) {
            vaultHTML += '<div style="font-size:10px;color:var(--text-muted);padding:8px">Noch keine Sessions gespeichert.</div>';
        } else {
            chatHistory.slice(-8).reverse().forEach(s => {
                const d = new Date(s.date);
                const dateStr = `${d.getDate()}.${d.getMonth()+1}`;
                vaultHTML += `<div style="padding:6px 10px;border-radius:6px;background:rgba(255,255,255,0.02);margin-bottom:4px;cursor:pointer;font-size:10px;display:flex;justify-content:space-between;transition:background 0.2s" onmouseover="this.style.background='rgba(59,130,246,0.08)'" onmouseout="this.style.background='rgba(255,255,255,0.02)'">
                    <span style="color:var(--text-secondary)">${dateStr} · ${s.agent}</span>
                    <span style="color:var(--text-muted)">${s.messageCount}💬 ${s.noteCount}📋 ${s.researchCount}🔬</span>
                </div>`;
            });
        }

        // Research Badge
        vaultHTML += '<div style="font-weight:700;color:var(--text-primary);font-size:11px;margin:16px 0 8px;letter-spacing:0.5px">🔬 RESEARCH MODI</div>';
        const modes = [
            { icon: '⚡', name: 'Fast Research', desc: 'Schnellantwort + Internet', color: '#00ff88' },
            { icon: '🧠', name: 'Deep Think', desc: 'Complex Reasoning', color: '#3b82f6' },
            { icon: '🔍', name: 'Faktencheck', desc: 'Quellen vergleichen', color: '#ffb800' },
        ];
        modes.forEach(m => {
            vaultHTML += `<div style="padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);margin-bottom:6px;display:flex;align-items:center;gap:8px">
                <span style="font-size:14px">${m.icon}</span>
                <div><div style="font-size:11px;color:${m.color};font-weight:600">${m.name}</div><div style="font-size:9px;color:var(--text-muted)">${m.desc}</div></div>
            </div>`;
        });
        vaultPanel.innerHTML = vaultHTML;

        // ═══ RIGHT TOP: GRAPHIFY CANVAS ═══
        const graphPanel = document.createElement('div');
        graphPanel.style.cssText = 'position:relative;overflow:hidden;background:rgba(6,6,8,0.8)';

        // Embed Graphify nodes/edges directly
        const gCanvas = document.createElement('canvas');
        gCanvas.width = 960;
        gCanvas.height = 520;
        gCanvas.style.cssText = 'width:100%;height:100%';
        graphPanel.appendChild(gCanvas);

        // Draw Graphify
        const gCtx = gCanvas.getContext('2d');
        const gNodes = [
            { id:'groq', label:'Groq', icon:'⚡', x:60, y:60, color:'#00ff88', group:'llm' },
            { id:'gemini', label:'Gemini', icon:'💎', x:180, y:40, color:'#4285f4', group:'llm' },
            { id:'openrouter', label:'OpenRouter', icon:'🌐', x:300, y:60, color:'#3b82f6', group:'llm' },
            { id:'hf', label:'HuggingFace', icon:'🤗', x:420, y:40, color:'#ff9d00', group:'llm' },
            { id:'nvidia', label:'NVIDIA NIM', icon:'🟩', x:540, y:60, color:'#76b900', group:'llm' },
            { id:'openai', label:'OpenAI', icon:'🧠', x:660, y:40, color:'#10b981', group:'llm' },
            { id:'anthropic', label:'Anthropic', icon:'🔮', x:780, y:60, color:'#f59e0b', group:'llm' },
            { id:'ollama', label:'Ollama', icon:'🦙', x:880, y:40, color:'#8b5cf6', group:'llm' },
            { id:'webui', label:'WebUI', icon:'🖥️', x:880, y:130, color:'#06b6d4', group:'llm' },
            { id:'pi', label:'Pi Agent', icon:'🔴', x:240, y:220, color:'#fa1e4e', group:'agent' },
            { id:'opus', label:'Opus 4.6', icon:'🔵', x:480, y:200, color:'#3b82f6', group:'agent' },
            { id:'geminiA', label:'Gemini Pro', icon:'🟢', x:720, y:220, color:'#00ff88', group:'agent' },
            { id:'obsidian', label:'Obsidian', icon:'🧠', x:320, y:380, color:'#a855f7', group:'system' },
            { id:'wispe', label:'Wispe™', icon:'✦', x:480, y:360, color:'#fa1e4e', group:'system' },
            { id:'wiki', label:'LLM Wiki', icon:'📚', x:640, y:380, color:'#ffb800', group:'system' },
            { id:'devkitz', label:'DEVKiTZ™', icon:'🏗️', x:800, y:360, color:'#ffb800', group:'system' },
        ];
        const gEdges = [
            ['groq','pi'],['gemini','geminiA'],['openrouter','geminiA'],['openai','opus'],['anthropic','opus'],
            ['hf','pi'],['nvidia','opus'],['webui','pi'],['ollama','pi'],
            ['pi','wispe'],['opus','wispe'],['geminiA','wispe'],
            ['wispe','obsidian'],['wispe','wiki'],['wispe','devkitz'],['gemini','wispe'],['wiki','obsidian'],
        ];
        // Draw edges
        gCtx.lineWidth = 1;
        gEdges.forEach(([from, to]) => {
            const a = gNodes.find(n => n.id === from);
            const b = gNodes.find(n => n.id === to);
            if (!a || !b) return;
            gCtx.strokeStyle = 'rgba(250,30,78,0.15)';
            gCtx.beginPath(); gCtx.moveTo(a.x, a.y); gCtx.lineTo(b.x, b.y); gCtx.stroke();
        });
        // Draw nodes
        gNodes.forEach(n => {
            gCtx.fillStyle = n.color + '18';
            gCtx.beginPath(); gCtx.arc(n.x, n.y, 22, 0, Math.PI*2); gCtx.fill();
            gCtx.strokeStyle = n.color + '55';
            gCtx.lineWidth = 1.5;
            gCtx.beginPath(); gCtx.arc(n.x, n.y, 22, 0, Math.PI*2); gCtx.stroke();
            gCtx.font = '16px sans-serif';
            gCtx.fillStyle = '#fff';
            gCtx.textAlign = 'center';
            gCtx.fillText(n.icon, n.x, n.y + 5);
            gCtx.font = '600 9px Inter, sans-serif';
            gCtx.fillStyle = n.color;
            gCtx.fillText(n.label, n.x, n.y + 36);
        });

        // Tooltip on hover
        const tooltip = document.createElement('div');
        tooltip.style.cssText = 'position:absolute;pointer-events:none;display:none;padding:8px 12px;background:rgba(10,10,16,0.95);border:1px solid rgba(250,30,78,0.3);border-radius:8px;font-size:11px;color:#e8e8ec;backdrop-filter:blur(10px);z-index:10';
        graphPanel.appendChild(tooltip);
        gCanvas.addEventListener('mousemove', e => {
            const rect = gCanvas.getBoundingClientRect();
            const sx = gCanvas.width / rect.width;
            const sy = gCanvas.height / rect.height;
            const mx = (e.clientX - rect.left) * sx;
            const my = (e.clientY - rect.top) * sy;
            let found = null;
            gNodes.forEach(n => {
                if (Math.hypot(n.x - mx, n.y - my) < 24) found = n;
            });
            if (found) {
                tooltip.style.display = 'block';
                tooltip.style.left = (e.clientX - rect.left + 16) + 'px';
                tooltip.style.top = (e.clientY - rect.top - 10) + 'px';
                const groupLabel = found.group === 'llm' ? '🌐 LLM Provider' : found.group === 'agent' ? '🤖 Agent' : '⚙️ System';
                tooltip.innerHTML = `<div style="font-weight:700;color:${found.color};margin-bottom:3px">${found.icon} ${found.label}</div><div style="color:var(--text-secondary);font-size:10px">${groupLabel}</div>`;
            } else {
                tooltip.style.display = 'none';
            }
        });

        // ═══ BOTTOM RIGHT: BRAIN CHAT ═══
        const chatPanel = document.createElement('div');
        chatPanel.style.cssText = 'border-top:1px solid rgba(250,30,78,0.15);padding:12px 16px;display:flex;flex-direction:column;gap:8px;background:rgba(10,10,16,0.6)';

        const chatOutput = document.createElement('div');
        chatOutput.style.cssText = 'flex:1;overflow-y:auto;font-size:11px;color:var(--text-secondary);font-family:var(--font-mono)';
        chatOutput.innerHTML = '<div style="color:#fa1e4e;font-weight:600">🧠 Brain Chat — Frage zu deinen Daten</div><div style="color:var(--text-muted);font-size:10px;margin-top:4px">Tippe eine Frage und erhalte Antworten mit Quellen und Zusammenhängen.</div>';
        chatPanel.appendChild(chatOutput);

        const chatRow = document.createElement('div');
        chatRow.style.cssText = 'display:flex;gap:8px';
        const chatInput = document.createElement('input');
        chatInput.type = 'text';
        chatInput.placeholder = 'Frage stellen...';
        chatInput.style.cssText = 'flex:1;padding:8px 12px;border-radius:8px;border:1px solid rgba(250,30,78,0.2);background:rgba(255,255,255,0.03);color:#e8e8ec;font-size:12px;font-family:var(--font-ui);outline:none';
        chatInput.addEventListener('keydown', async e => {
            if (e.key === 'Enter' && chatInput.value.trim()) {
                const q = chatInput.value.trim();
                chatInput.value = '';
                chatOutput.innerHTML += `<div style="margin-top:8px;color:#3b82f6">👤 ${q}</div>`;
                chatOutput.innerHTML += '<div style="color:var(--text-muted);font-size:10px">⏳ Denke nach...</div>';
                chatOutput.scrollTop = chatOutput.scrollHeight;
                if (typeof WispeCopilot !== 'undefined') {
                    const reply = await WispeCopilot.chat(`Beantworte basierend auf dem Wissenskontext: ${q}`);
                    // Entferne "Denke nach"
                    chatOutput.lastChild.remove();
                    chatOutput.innerHTML += `<div style="margin-top:4px;color:var(--text-primary);line-height:1.5">${reply.replace(/\n/g, '<br>')}</div>`;
                    chatOutput.innerHTML += '<div style="font-size:9px;color:var(--text-muted);margin-top:4px">📌 Quellen: Wispe™ Copilot · Chat-Kontext · Provider: ' + (WispeCopilot.getConfig?.()?.provider || 'gemini') + '</div>';
                    // Persistieren
                    if (typeof ChatPersistence !== 'undefined') {
                        ChatPersistence.appendMessage('user', q, { context: 'brain-view' });
                        ChatPersistence.appendMessage('assistant', reply, { context: 'brain-view' });
                    }
                }
                chatOutput.scrollTop = chatOutput.scrollHeight;
            }
        });
        const chatSend = document.createElement('button');
        chatSend.textContent = '🔍';
        chatSend.style.cssText = 'padding:8px 14px;border-radius:8px;background:rgba(250,30,78,0.15);border:1px solid rgba(250,30,78,0.3);color:#fa1e4e;font-size:14px;cursor:pointer;transition:background 0.2s';
        chatSend.onclick = () => { chatInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); };
        chatRow.appendChild(chatInput);
        chatRow.appendChild(chatSend);
        chatPanel.appendChild(chatRow);

        // ═══ CLOSE BUTTON ═══
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '✕ Schließen';
        closeBtn.style.cssText = 'position:fixed;top:16px;right:16px;z-index:10001;padding:8px 18px;border-radius:8px;background:rgba(250,30,78,0.15);border:1px solid rgba(250,30,78,0.3);color:#fa1e4e;font-size:12px;cursor:pointer;font-family:var(--font-ui);font-weight:600';
        closeBtn.onclick = () => overlay.remove();

        // Assemble
        overlay.appendChild(vaultPanel);
        overlay.appendChild(graphPanel);
        overlay.appendChild(chatPanel);
        document.body.appendChild(overlay);
        document.body.appendChild(closeBtn);

        // ESC to close
        const escHandler = e => {
            if (e.key === 'Escape') {
                overlay.remove();
                closeBtn.remove();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
    }

    // ═══ MODEL WECHSELN ═══
    const MODEL_PRESETS = {
        // ── Groq (Free, Schnell) ──
        'llama': { provider: 'groq', model: 'llama-3.3-70b-versatile', endpoint: 'https://api.groq.com/openai/v1/chat/completions' },
        'llama-8b': { provider: 'groq', model: 'llama-3.1-8b-instant', endpoint: 'https://api.groq.com/openai/v1/chat/completions' },
        'gemma': { provider: 'groq', model: 'gemma2-9b-it', endpoint: 'https://api.groq.com/openai/v1/chat/completions' },
        'mixtral': { provider: 'groq', model: 'mixtral-8x7b-32768', endpoint: 'https://api.groq.com/openai/v1/chat/completions' },
        // ── Gemini (Direct Google API) ──
        'gemini': { provider: 'gemini', model: 'gemini-2.5-flash-preview-05-20', endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' },
        'gemini-flash': { provider: 'gemini', model: 'gemini-2.0-flash', endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' },
        // ── OpenRouter (Multi-Provider Gateway) ──
        'deepseek': { provider: 'openrouter', model: 'deepseek/deepseek-chat', endpoint: 'https://openrouter.ai/api/v1/chat/completions' },
        'mistral': { provider: 'openrouter', model: 'mistralai/mistral-large', endpoint: 'https://openrouter.ai/api/v1/chat/completions' },
        // ── HuggingFace (Inference API) ──
        'hf-llama': { provider: 'huggingface', model: 'meta-llama/Llama-3.3-70B-Instruct', endpoint: 'https://api-inference.huggingface.co/models/meta-llama/Llama-3.3-70B-Instruct/v1/chat/completions' },
        'hf-qwen': { provider: 'huggingface', model: 'Qwen/Qwen2.5-72B-Instruct', endpoint: 'https://api-inference.huggingface.co/models/Qwen/Qwen2.5-72B-Instruct/v1/chat/completions' },
        'hf-mistral': { provider: 'huggingface', model: 'mistralai/Mistral-Nemo-Instruct-2407', endpoint: 'https://api-inference.huggingface.co/models/mistralai/Mistral-Nemo-Instruct-2407/v1/chat/completions' },
        // ── NVIDIA NIM (Cloud GPU) ──
        'nim-llama': { provider: 'nvidia', model: 'meta/llama-3.3-70b-instruct', endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions' },
        'nim-mixtral': { provider: 'nvidia', model: 'mistralai/mixtral-8x22b-instruct-v0.1', endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions' },
        'nim-nemotron': { provider: 'nvidia', model: 'nvidia/nemotron-4-340b-instruct', endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions' },
        // ── OpenAI ──
        'gpt-4o': { provider: 'openai', model: 'gpt-4o', endpoint: 'https://api.openai.com/v1/chat/completions' },
        'gpt-4o-mini': { provider: 'openai', model: 'gpt-4o-mini', endpoint: 'https://api.openai.com/v1/chat/completions' },
        // ── Anthropic ──
        'claude': { provider: 'anthropic', model: 'claude-sonnet-4-20250514', endpoint: 'https://api.anthropic.com/v1/messages' },
        'haiku': { provider: 'anthropic', model: 'claude-3-5-haiku-latest', endpoint: 'https://api.anthropic.com/v1/messages' },
        // ── WebUI (Lokale LLMs) ──
        'local': { provider: 'webui', model: 'default', endpoint: 'http://localhost:3000/api/chat/completions' },
        'webui': { provider: 'webui', model: 'default', endpoint: 'http://localhost:3000/api/chat/completions' },
        'lmstudio': { provider: 'webui', model: 'default', endpoint: 'http://localhost:1234/v1/chat/completions' },
        'ollama-api': { provider: 'webui', model: 'llama3.3', endpoint: 'http://localhost:11434/v1/chat/completions' },
    };

    function _switchModel(name) {
        const key = name.toLowerCase().trim();
        const preset = MODEL_PRESETS[key];
        if (preset && typeof WispeCopilot !== 'undefined') {
            WispeCopilot.saveConfig({ provider: preset.provider, model: preset.model, endpoint: preset.endpoint });
            return [
                { type: 'success', text: `Modell gewechselt → ${preset.model}` },
                { type: 'system', text: `Provider: ${preset.provider} · Endpoint: ${preset.endpoint}` },
            ];
        }
        // Freitext-Model (custom)
        if (typeof WispeCopilot !== 'undefined') {
            WispeCopilot.saveConfig({ model: key });
            return [{ type: 'success', text: `Modell gesetzt: ${key} (Custom)` }];
        }
        return [{ type: 'error', text: 'Copilot nicht geladen.' }];
    }

    // ═══ GRAPHIFY VIEW ═══
    function _showGraphify() {
        let overlay = document.getElementById('graphifyOverlay');
        if (overlay) { overlay.remove(); return; }

        overlay = document.createElement('div');
        overlay.id = 'graphifyOverlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(4,4,6,0.95);display:flex;flex-direction:column;align-items:center;justify-content:center;backdrop-filter:blur(20px)';

        const nodes = [
            // LLMs (Cloud)
            { id: 'groq', label: 'Groq', icon: '⚡', x: 80, y: 100, color: '#00ff88', group: 'llm' },
            { id: 'gemini-d', label: 'Gemini', icon: '💎', x: 230, y: 60, color: '#4285f4', group: 'llm' },
            { id: 'openrouter', label: 'OpenRouter', icon: '🌐', x: 380, y: 100, color: '#3b82f6', group: 'llm' },
            { id: 'huggingface', label: 'HuggingFace', icon: '🤗', x: 530, y: 60, color: '#ff9d00', group: 'llm' },
            { id: 'nvidia', label: 'NVIDIA NIM', icon: '🟩', x: 680, y: 100, color: '#76b900', group: 'llm' },
            { id: 'openai', label: 'OpenAI', icon: '🧠', x: 830, y: 60, color: '#10b981', group: 'llm' },
            { id: 'anthropic', label: 'Anthropic', icon: '🔮', x: 980, y: 100, color: '#f59e0b', group: 'llm' },
            // LLMs (Lokal)
            { id: 'ollama', label: 'Ollama', icon: '🦙', x: 1130, y: 60, color: '#8b5cf6', group: 'llm' },
            { id: 'webui', label: 'WebUI', icon: '🖥️', x: 1130, y: 180, color: '#06b6d4', group: 'llm' },
            // Agenten
            { id: 'pi', label: 'Pi Agent', icon: '🔴', x: 300, y: 300, color: '#fa1e4e', group: 'agent' },
            { id: 'opus', label: 'Opus 4.6', icon: '🔵', x: 600, y: 280, color: '#3b82f6', group: 'agent' },
            { id: 'gemini-a', label: 'Gemini Pro', icon: '🟢', x: 900, y: 300, color: '#00ff88', group: 'agent' },
            // System
            { id: 'obsidian', label: 'Obsidian Vault', icon: '🧠', x: 400, y: 460, color: '#a855f7', group: 'system' },
            { id: 'wispe', label: 'Wispe™', icon: '✦', x: 600, y: 440, color: '#fa1e4e', group: 'system' },
            { id: 'devkitz', label: 'DEVKiTZ™', icon: '🏗️', x: 800, y: 460, color: '#ffb800', group: 'system' },
        ];
        const edges = [
            ['groq','pi'], ['gemini-d','gemini-a'], ['openrouter','gemini-a'], ['openai','opus'], ['anthropic','opus'],
            ['huggingface','pi'], ['nvidia','opus'], ['webui','pi'], ['ollama','pi'],
            ['pi','wispe'], ['opus','wispe'], ['gemini-a','wispe'],
            ['wispe','obsidian'], ['wispe','devkitz'], ['gemini-d','wispe'],
        ];

        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 580;
        canvas.style.cssText = 'border-radius:16px;border:1px solid rgba(250,30,78,0.2);max-width:95vw';
        overlay.appendChild(canvas);

        // Close Button
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '✕ Schließen';
        closeBtn.style.cssText = 'margin-top:16px;padding:10px 24px;background:rgba(250,30,78,0.15);border:1px solid rgba(250,30,78,0.3);color:#fa1e4e;border-radius:8px;font-family:var(--font-ui);font-weight:700;cursor:pointer';
        closeBtn.onclick = () => overlay.remove();
        overlay.appendChild(closeBtn);

        document.body.appendChild(overlay);

        // Draw
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#040406';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Edges
        edges.forEach(([from, to]) => {
            const a = nodes.find(n => n.id === from);
            const b = nodes.find(n => n.id === to);
            if (!a || !b) return;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = 'rgba(250,30,78,0.15)';
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        // Nodes
        nodes.forEach(n => {
            // Glow
            const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 40);
            grad.addColorStop(0, n.color + '33');
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.fillRect(n.x - 40, n.y - 40, 80, 80);

            // Circle
            ctx.beginPath();
            ctx.arc(n.x, n.y, 22, 0, Math.PI * 2);
            ctx.fillStyle = n.color + '20';
            ctx.fill();
            ctx.strokeStyle = n.color;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Label
            ctx.fillStyle = '#e8e8ec';
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(n.label, n.x, n.y + 38);
            ctx.font = '16px sans-serif';
            ctx.fillText(n.icon, n.x, n.y + 5);
        });

        // Title
        ctx.fillStyle = '#fa1e4e';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('🔮 GRAPHIFY — LLM + Agent + System Graph', 20, 30);
    }

    // ═══ AGENT WECHSELN ═══
    function switchAgent(name) {
        const key = name.toLowerCase().replace(/\s/g, '');
        if (key === 'pi' || key === 'pi-agent' || key === 'piagent') {
            activeAgent = 'pi';
        } else if (key === 'opus' || key === '4.6' || key === 'opus4.6') {
            activeAgent = 'opus';
        } else if (key === 'gemini' || key === 'pro' || key === 'geminipro') {
            activeAgent = 'gemini';
        } else {
            return [{ type: 'error', text: `Unbekannter Agent: '${escapeHTML(name)}'. Verfügbar: pi, opus, gemini` }];
        }
        _updateAgentUI();
        return [
            { type: 'success', text: `Agent gewechselt → ${AGENTS[activeAgent].icon} ${AGENTS[activeAgent].name}` },
            { type: 'system', text: `Rolle: ${AGENTS[activeAgent].role} — ${AGENTS[activeAgent].desc}` },
        ];
    }

    function _updateAgentUI() {
        const agent = AGENTS[activeAgent];
        // Agent-Indikator in der Console
        const agentBadge = document.getElementById('consoleAgentBadge');
        if (agentBadge) {
            agentBadge.innerHTML = `${agent.icon} ${agent.name}`;
            agentBadge.style.color = agent.color;
        }
        // Agent-Chips aktualisieren
        document.querySelectorAll('.agent-chip').forEach(chip => {
            chip.classList.toggle('active', chip.dataset.agent === activeAgent);
        });
    }

    function init() {
        const closeBtn = document.getElementById('consoleClose');
        if (closeBtn) closeBtn.addEventListener('click', hide);

        // Tab switching
        document.querySelectorAll('.console-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const panel = tab.dataset.panel;
                switchTab(panel);
            });
        });

        // Terminal input
        const input = document.getElementById('terminalInput');
        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const cmd = input.value.trim();
                    input.value = '';
                    executeCommand(cmd);
                }
            });
        }

        // ESC key global
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                toggle();
            }
        });

        // Agent-Chips klickbar machen
        document.querySelectorAll('.agent-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                switchAgent(chip.dataset.agent);
                const output = document.getElementById('terminalOutput');
                const agent = AGENTS[activeAgent];
                appendLine(output, 'success', `${agent.icon} ${agent.name} aktiviert`);
            });
        });

        // OpenCode-Button im OpenCode Tab
        const btnLaunch = document.getElementById('btnLaunchOpenCode');
        if (btnLaunch) {
            btnLaunch.addEventListener('click', () => {
                _launchOpenCode();
                if (typeof Hyperreal !== 'undefined') Hyperreal.explode(btnLaunch);
            });
        }

        // Initial Agent UI
        _updateAgentUI();

        // Startup-Meldung
        const output = document.getElementById('terminalOutput');
        if (output) {
            const welcomeHTML = `<span class="term-prompt">wispe™</span> Hyperreal v2.0 · ${AGENTS[activeAgent].icon} ${AGENTS[activeAgent].name} aktiv`;
            const div = document.createElement('div');
            div.className = 'term-line system';
            div.innerHTML = welcomeHTML;
            // Vor bestehenden Text einfügen
            if (output.firstChild) output.insertBefore(div, output.firstChild);
            else output.appendChild(div);
        }
    }

    function show() {
        const bar = document.getElementById('consoleBar');
        if (bar) {
            bar.classList.remove('hidden');
            bar.style.animation = 'none';
            bar.offsetHeight;
            bar.style.animation = '';
            isOpen = true;
            setTimeout(() => {
                document.getElementById('terminalInput')?.focus();
            }, 100);
        }
    }

    function hide() {
        const bar = document.getElementById('consoleBar');
        if (bar) {
            bar.classList.add('hidden');
            isOpen = false;
        }
    }

    function toggle() {
        if (isOpen) hide();
        else show();
    }

    function switchTab(panelName) {
        document.querySelectorAll('.console-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.panel === panelName);
        });
        document.querySelectorAll('.console-panel').forEach(p => {
            p.classList.toggle('active', p.id === `panel${capitalize(panelName)}`);
        });
        if (panelName === 'terminal') {
            setTimeout(() => document.getElementById('terminalInput')?.focus(), 50);
        }
    }

    async function executeCommand(rawCmd) {
        // ═══ DEBOUNCE: Mehrfach-Drücken verhindern ═══
        if (_cmdLock) return;
        _cmdLock = true;
        setTimeout(() => { _cmdLock = false; }, DEBOUNCE_MS);

        const output = document.getElementById('terminalOutput');
        if (!output || !rawCmd) { _cmdLock = false; return; }

        // Echo
        appendLine(output, 'system', `<span class="term-prompt">❯</span> ${escapeHTML(rawCmd)}`);

        const cmd = rawCmd.toLowerCase().trim();
        const parts = cmd.split(/\s+/);
        const base = parts[0];
        const arg = parts.slice(1).join(' ');

        try {
            // Agent-Wechsel
            if (base === 'agent' && arg) {
                const lines = switchAgent(arg);
                lines.forEach(line => appendLine(output, line.type, line.text));
            }
            // Model-Wechsel
            else if (base === 'model' && arg) {
                const lines = _switchModel(arg);
                lines.forEach(line => appendLine(output, line.type, line.text));
            }
            // Superpower Check
            else if (base === 'superpower') {
                appendLine(output, 'system', '⚡ Superpower Check gestartet...');
                const topic = arg || 'DEVKiTZ Ecosystem';
                if (typeof WispeCopilot !== 'undefined') {
                    const reply = await WispeCopilot.chat(
                        `Führe einen Superpower-Check durch zum Thema "${topic}". ` +
                        `Suche nach: 1) Beste Open-Source Tools 2) Vergleich der Ansätze 3) Empfehlung für DEVKiTZ™. ` +
                        `Gib eine kompakte, strukturierte Analyse. Anti-RAG Modus: Kondensiere auf die Essenz.`
                    );
                    reply.split('\n').forEach(line => appendLine(output, 'success', line));
                } else {
                    appendLine(output, 'error', 'Copilot nicht konfiguriert. Setup → Copilot.');
                }
            }
            // OpenSwarm Content
            else if (base === 'swarm') {
                if (!arg) {
                    appendLine(output, 'error', 'Usage: swarm [topic]  z.B. swarm KI-Newsletter');
                } else {
                    appendLine(output, 'system', '🐝 OpenSwarm startet Sub-Agenten...');
                    appendLine(output, 'system', '  🔍 Researcher → Thema analysieren');
                    appendLine(output, 'system', '  ✍️ Writer → Content erstellen');
                    appendLine(output, 'system', '  🎯 SEO → Keywords optimieren');
                    appendLine(output, 'system', '  ✅ Editor → Finalisieren');
                    if (typeof WispeCopilot !== 'undefined') {
                        const reply = await WispeCopilot.chat(
                            `Du bist ein OpenSwarm Content-Team. Erstelle professionellen Content zum Thema "${arg}". ` +
                            `Durchlaufe 4 Phasen: 1) RESEARCH: 3 Kernfakten 2) WRITE: Strukturierter Artikel (300 Worte) ` +
                            `3) SEO: 5 Keywords + Meta-Description 4) EDIT: Finale Version. Auf Deutsch.`
                        );
                        reply.split('\n').forEach(line => appendLine(output, 'success', line));
                        // Auto-Export nach Obsidian
                        if (typeof ObsidianBridge !== 'undefined') {
                            await ObsidianBridge.exportNote(reply, 'notiz', { tags: ['swarm', 'content', arg.split(' ')[0]], speaker: 'OpenSwarm' });
                            appendLine(output, 'success', '🧠 Content nach Obsidian exportiert!');
                        }
                    } else {
                        appendLine(output, 'error', 'Copilot nicht konfiguriert.');
                    }
                }
            }
            // Copilot Chat
            else if (base === 'copilot' && arg) {
                appendLine(output, 'system', '🤖 Copilot denkt...');
                if (typeof WispeCopilot !== 'undefined') {
                    const reply = await WispeCopilot.processCommand(arg);
                    reply.split('\n').forEach(line => appendLine(output, 'success', line));
                } else {
                    appendLine(output, 'error', 'Copilot nicht verfügbar.');
                }
            }
            // Slash-Commands (Copilot)
            else if (rawCmd.startsWith('/') && typeof WispeCopilot !== 'undefined') {
                appendLine(output, 'system', '🤖 Processing...');
                const reply = await WispeCopilot.processCommand(rawCmd);
                reply.split('\n').forEach(line => appendLine(output, 'success', line));
            }
            // ═══ RESEARCH MODI ═══
            else if (base === 'fast' && arg) {
                await _handleResearch('fast', arg, output);
            }
            else if (base === 'think' && arg) {
                await _handleResearch('think', arg, output);
            }
            else if (base === 'fakecheck' && arg) {
                await _handleResearch('fakecheck', arg, output);
            }
            // ═══ NOTE EXTRAHIEREN ═══
            else if (base === 'note') {
                _handleNote(arg, output);
            }
            // ═══ BRAIN VIEW ═══
            else if (base === 'brain') {
                _showBrainView();
                appendLine(output, 'success', '🧠 Knowledge Brain View geöffnet');
            }
            // Standard-Befehle
            else {
                const handler = COMMANDS[base];
                if (handler) {
                    const lines = handler();
                    lines.forEach(line => appendLine(output, line.type, line.text));
                } else {
                    appendLine(output, 'error', `Unbekannter Befehl: '${escapeHTML(base)}'. Tippe 'help'.`);
                }
            }
        } catch (err) {
            appendLine(output, 'error', `❌ Fehler: ${err.message || err}`);
        }

        output.scrollTop = output.scrollHeight;
    }

    function appendLine(container, type, text) {
        if (!container) return;
        const div = document.createElement('div');
        div.className = `term-line ${type}`;
        div.innerHTML = `<span class="term-prompt">wispe™</span> ${text}`;
        container.appendChild(div);
    }

    function capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    return { init, show, hide, toggle, switchAgent, get isOpen() { return isOpen; }, get activeAgent() { return activeAgent; } };
})();
