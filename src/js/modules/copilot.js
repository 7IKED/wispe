// ═══════════════════════════════════════════
// COPILOT.JS — DkZ Copilot Bridge
// RAG, Slash-Commands, Inline-Suggestions
// ═══════════════════════════════════════════

const WispeCopilot = (() => {
  const STORAGE_KEY = 'wispe-copilot-config';

  const defaults = {
    enabled: true,
    provider: 'gemini',
    apiKey: 'AIzaSyDquV5JdPoLr_C9pqUD6J3vAcSQ_opuy_E',
    model: 'gemini-2.5-flash-preview-05-20',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    systemPrompt: 'Du bist Wispe-Copilot, ein hilfreicher Assistent im DEVKiTZ™ Ökosystem. Du hilfst bei der Zusammenfassung und Organisation von Sprachnotizen. Antworte kurz und strukturiert auf Deutsch.'
  };

  let config = { ...defaults };
  let messageHistory = [];

  // ═══ CONFIG ═══
  function loadConfig() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) config = { ...defaults, ...JSON.parse(saved) };
    } catch (e) { /* silent */ }
    return config;
  }

  function saveConfig(updates) {
    config = { ...config, ...updates };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }

  // ═══ CHAT API ═══
  async function chat(userMessage, context = '') {
    if (!config.apiKey) {
      return '⚠️ Kein API-Key konfiguriert. Gehe zu Setup → Copilot um einen Key einzutragen.';
    }

    // Session sicherstellen
    if (typeof ChatPersistence !== 'undefined') {
      ChatPersistence.getOrCreateSession(config.provider, config.provider, config.model);
      ChatPersistence.appendMessage('user', userMessage, { provider: config.provider, model: config.model });
    }

    const messages = [
      { role: 'system', content: config.systemPrompt + (context ? `\n\nKontext:\n${context}` : '') },
      ...messageHistory.slice(-6),
      { role: 'user', content: userMessage }
    ];

    try {
      const res = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({ model: config.model, messages, temperature: 0.3, max_tokens: 1024 })
      });

      if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content || 'Keine Antwort';

      messageHistory.push({ role: 'user', content: userMessage });
      messageHistory.push({ role: 'assistant', content: reply });
      if (messageHistory.length > 20) messageHistory = messageHistory.slice(-12);

      // Persistieren: Assistant-Antwort
      if (typeof ChatPersistence !== 'undefined') {
        ChatPersistence.appendMessage('assistant', reply, { provider: config.provider, model: config.model });
      }

      return reply;
    } catch (err) {
      return `❌ Copilot-Fehler: ${err.message}`;
    }
  }

  // ═══ SLASH COMMANDS ═══
  const slashCommands = {
    '/zusammenfassung': async (transcript) => {
      return await chat(`Fasse dieses Transkript in 3-5 Stichpunkten zusammen:\n\n${transcript}`);
    },
    '/todos': async (transcript) => {
      return await chat(`Extrahiere alle Aufgaben und To-Dos aus diesem Transkript als Checkliste:\n\n${transcript}`);
    },
    '/notiz': async (text) => {
      return await chat(`Verbessere und strukturiere diese Notiz:\n\n${text}`);
    },
    '/meeting': async (transcript) => {
      return await chat(`Erstelle ein Protokoll aus diesem Meeting-Transkript mit: Teilnehmer, Themen, Entscheidungen, Action Items:\n\n${transcript}`);
    },
    '/tags': async (transcript) => {
      return await chat(`Generiere 5-8 relevante Tags (als Hashtags) für diesen Text:\n\n${transcript}`);
    },
    '/help': async () => {
      return `🤖 **Wispe-Copilot Befehle:**

/zusammenfassung — Transkript zusammenfassen
/todos — Aufgaben extrahieren
/notiz — Notiz optimieren
/meeting — Meeting-Protokoll erstellen
/tags — Tags generieren
/help — Diese Hilfe

Tippe einfach eine Frage für freien Chat.`;
    }
  };

  async function processCommand(input, currentTranscript = '') {
    const cmd = Object.keys(slashCommands).find(c => input.startsWith(c));
    if (cmd) {
      const arg = input.slice(cmd.length).trim() || currentTranscript;
      return await slashCommands[cmd](arg);
    }
    return await chat(input, currentTranscript);
  }

  // ═══ INLINE SUGGESTIONS ═══
  async function getInlineSuggestion(partialTranscript) {
    if (!config.enabled || !config.apiKey || partialTranscript.length < 50) return null;
    try {
      return await chat(
        `Basierend auf dem bisherigen Text, schlage einen kurzen nächsten Schritt oder eine Frage vor (max 1 Satz):\n\n${partialTranscript}`,
        ''
      );
    } catch { return null; }
  }

  // ═══ SETUP UI ═══
  function renderSetupSection() {
    return `
      <section class="setup-section">
        <div class="section-head" data-toggle="copilot">
          <span class="sec-icon">🤖</span>
          <span class="sec-title">Wispe-Copilot</span>
          <span class="sec-status" id="copilotStatus">${config.apiKey ? 'Bereit' : 'Nicht konfiguriert'}</span>
          <span class="sec-chevron">›</span>
        </div>
        <div class="section-body collapsed" id="bodyCopilot">
          <div class="agent-grid">
            <div class="agent-card">
              <div class="agent-name">🧠 Copilot</div>
              <div class="agent-desc">KI-Assistent</div>
              <label class="switch"><input type="checkbox" id="copilotEnabled" ${config.enabled ? 'checked' : ''}><span class="slider"></span></label>
            </div>
          </div>
          <div class="field-group" style="margin-top:12px">
            <label>Provider</label>
            <select id="copilotProvider" style="width:100%;padding:10px;background:var(--bg-card);border:1px solid var(--border);border-radius:8px;color:var(--text-primary);font-family:var(--font-main)">
              <option value="groq" ${config.provider === 'groq' ? 'selected' : ''}>Groq (Free)</option>
              <option value="gemini" ${config.provider === 'gemini' ? 'selected' : ''}>Gemini (Google AI)</option>
              <option value="openrouter" ${config.provider === 'openrouter' ? 'selected' : ''}>OpenRouter</option>
              <option value="huggingface" ${config.provider === 'huggingface' ? 'selected' : ''}>HuggingFace</option>
              <option value="nvidia" ${config.provider === 'nvidia' ? 'selected' : ''}>NVIDIA NIM</option>
              <option value="openai" ${config.provider === 'openai' ? 'selected' : ''}>OpenAI</option>
              <option value="anthropic" ${config.provider === 'anthropic' ? 'selected' : ''}>Anthropic</option>
              <option value="webui" ${config.provider === 'webui' ? 'selected' : ''}>WebUI (Lokal)</option>
              <option value="custom" ${config.provider === 'custom' ? 'selected' : ''}>Custom Endpoint</option>
            </select>
          </div>
          <div class="field-group">
            <label>API Key</label>
            <input type="password" id="copilotApiKey" value="${config.apiKey}" placeholder="gsk_..." spellcheck="false">
          </div>
          <div class="field-group">
            <label>Model</label>
            <input type="text" id="copilotModel" value="${config.model}" placeholder="llama-3.3-70b-versatile" spellcheck="false">
          </div>
          <div class="field-group">
            <label>Endpoint URL</label>
            <input type="url" id="copilotEndpoint" value="${config.endpoint}" placeholder="https://api.groq.com/openai/v1/chat/completions" spellcheck="false">
          </div>
          <div class="field-actions" style="margin-top:12px">
            <button class="btn-primary" id="btnCopilotSave">💾 Speichern</button>
            <button class="btn-secondary" id="btnCopilotTest">🧪 Test</button>
          </div>
        </div>
      </section>
    `;
  }

  function bindSetupEvents() {
    const providerPresets = {
      groq: { endpoint: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile' },
      gemini: { endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.5-flash-preview-05-20' },
      openrouter: { endpoint: 'https://openrouter.ai/api/v1/chat/completions', model: 'google/gemini-2.0-flash-exp:free' },
      huggingface: { endpoint: 'https://api-inference.huggingface.co/models/meta-llama/Llama-3.3-70B-Instruct/v1/chat/completions', model: 'meta-llama/Llama-3.3-70B-Instruct' },
      nvidia: { endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions', model: 'meta/llama-3.3-70b-instruct' },
      openai: { endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
      anthropic: { endpoint: 'https://api.anthropic.com/v1/messages', model: 'claude-3-5-haiku-latest' },
      webui: { endpoint: 'http://localhost:3000/api/chat/completions', model: 'default' },
      custom: { endpoint: '', model: '' }
    };

    document.getElementById('copilotProvider')?.addEventListener('change', (e) => {
      const preset = providerPresets[e.target.value];
      if (preset) {
        document.getElementById('copilotEndpoint').value = preset.endpoint;
        document.getElementById('copilotModel').value = preset.model;
      }
    });

    document.getElementById('btnCopilotSave')?.addEventListener('click', () => {
      saveConfig({
        enabled: document.getElementById('copilotEnabled')?.checked ?? true,
        provider: document.getElementById('copilotProvider')?.value || 'groq',
        apiKey: document.getElementById('copilotApiKey')?.value || '',
        model: document.getElementById('copilotModel')?.value || '',
        endpoint: document.getElementById('copilotEndpoint')?.value || ''
      });
      const s = document.getElementById('copilotStatus');
      if (s) s.textContent = config.apiKey ? 'Bereit' : 'Nicht konfiguriert';
    });

    document.getElementById('btnCopilotTest')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnCopilotTest');
      btn.textContent = '⏳ ...';
      btn.disabled = true;
      // Erst speichern
      document.getElementById('btnCopilotSave')?.click();
      const reply = await chat('Sage kurz Hallo und bestätige, dass die Verbindung funktioniert.');
      alert(reply);
      btn.textContent = '🧪 Test';
      btn.disabled = false;
    });
  }

  loadConfig();

  return {
    chat, processCommand, getInlineSuggestion,
    loadConfig, saveConfig, getConfig: () => config,
    renderSetupSection, bindSetupEvents
  };
})();
