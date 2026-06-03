// ═══════════════════════════════════════════════════
// CHAT-PERSISTENCE.JS — Chat-Verlauf & Research als .md
// Datenfluss: Chat → lokales Archiv → Wiki extrahiert → Notizen → Obsidian raw/
// ═══════════════════════════════════════════════════

const ChatPersistence = (() => {
  const STORAGE_KEY = 'wispe-chat-sessions';
  const MAX_SESSIONS = 100;

  let currentSession = null;
  let sessions = [];

  // ═══ SESSION MANAGEMENT ═══
  function startSession(agent, provider, model) {
    const now = new Date();
    currentSession = {
      id: `chat_${now.toISOString().replace(/[:.]/g, '-')}`,
      startedAt: now.toISOString(),
      agent: agent || 'Pi Agent',
      provider: provider || 'gemini',
      model: model || 'gemini-2.5-flash',
      messages: [],
      notes: [],     // Extrahierte Notizen (Schema-konform)
      research: []   // Research-Ergebnisse
    };
    _saveSessions();
    return currentSession;
  }

  function getOrCreateSession(agent, provider, model) {
    if (!currentSession) startSession(agent, provider, model);
    return currentSession;
  }

  // ═══ NACHRICHTEN ANHÄNGEN ═══
  function appendMessage(role, content, metadata = {}) {
    if (!currentSession) startSession();
    const msg = {
      timestamp: new Date().toISOString(),
      role: role,  // 'user' | 'assistant' | 'system'
      content: content,
      metadata: metadata  // { command, provider, model, duration }
    };
    currentSession.messages.push(msg);
    _saveSessions();
    _autoSaveChatLog();
    return msg;
  }

  // ═══ NOTIZ EXTRAHIEREN (nach Schema → Obsidian raw/) ═══
  function extractNote(content, category, tags = []) {
    if (!currentSession) return null;
    const note = {
      id: `note_${Date.now()}`,
      timestamp: new Date().toISOString(),
      category: category || 'notiz',
      content: content,
      tags: tags,
      source: 'chat',
      sessionId: currentSession.id
    };
    currentSession.notes.push(note);
    _saveSessions();

    // → Obsidian raw/ Export (nur Notizen, NICHT der ganze Log)
    _exportNoteToObsidian(note);
    return note;
  }

  // ═══ RESEARCH SPEICHERN ═══
  function saveResearch(topic, mode, content, sources = []) {
    if (!currentSession) startSession();
    const research = {
      id: `research_${Date.now()}`,
      timestamp: new Date().toISOString(),
      topic: topic,
      mode: mode,  // 'fast' | 'deep' | 'think' | 'fakecheck' | 'superpower' | 'swarm'
      content: content,
      sources: sources,
      sessionId: currentSession.id
    };
    currentSession.research.push(research);
    _saveSessions();

    // Research als separate .md speichern
    _saveResearchFile(research);
    return research;
  }

  // ═══ CHAT-LOG ALS .MD SPEICHERN (lokal, NICHT Obsidian) ═══
  function _autoSaveChatLog() {
    if (!currentSession || !window.wispeFS) return;
    const md = _sessionToMarkdown(currentSession);
    const filename = `${currentSession.id}.md`;
    const filePath = `data/chats/${filename}`;

    try {
      window.wispeFS.writeNote(filePath, md).catch(() => {
        // Fallback: localStorage
        localStorage.setItem(`wispe-chatlog-${currentSession.id}`, md);
      });
    } catch (e) {
      localStorage.setItem(`wispe-chatlog-${currentSession.id}`, _sessionToMarkdown(currentSession));
    }
  }

  // ═══ NOTIZ → OBSIDIAN raw/ ═══
  function _exportNoteToObsidian(note) {
    if (typeof ObsidianBridge === 'undefined') return;
    const cfg = ObsidianBridge.getConfig();
    if (!cfg.vaultPath || !cfg.autoExport) return;

    const catIcons = { notiz: '📋', idee: '💡', meeting: '🎙️', research: '🔬', lead: '📊', archiv: '📦' };
    const now = new Date(note.timestamp);
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');

    let md = '---\n';
    md += `date: ${dateStr}\n`;
    md += `time: "${now.toTimeString().split(' ')[0]}"\n`;
    md += `category: ${note.category}\n`;
    md += `source: wispe-chat\n`;
    md += `session: ${note.sessionId}\n`;
    md += `tags:\n  - wispe\n  - ${note.category}\n`;
    note.tags.forEach(t => { md += `  - ${t}\n`; });
    md += '---\n\n';
    md += `# ${catIcons[note.category] || '📝'} ${note.category.charAt(0).toUpperCase() + note.category.slice(1)}\n\n`;
    md += `> Extrahiert von [[Wispe™ Chat]] am [[${dateStr}]]\n\n`;
    md += note.content + '\n';

    const filename = `${dateStr}_${timeStr}_${note.category}.md`;
    const filePath = `${cfg.vaultPath}/raw/${filename}`;

    if (window.wispeFS) {
      window.wispeFS.writeNote(filePath, md).catch(() => {});
    }
  }

  // ═══ RESEARCH → .md Datei ═══
  function _saveResearchFile(research) {
    if (!window.wispeFS) {
      localStorage.setItem(`wispe-research-${research.id}`, JSON.stringify(research));
      return;
    }

    const now = new Date(research.timestamp);
    const dateStr = now.toISOString().split('T')[0];
    const safeTopic = research.topic.replace(/[^a-zA-Z0-9äöüÄÖÜß\s-]/g, '').replace(/\s+/g, '-').substring(0, 50);

    let md = '---\n';
    md += `date: ${dateStr}\n`;
    md += `topic: "${research.topic}"\n`;
    md += `mode: ${research.mode}\n`;
    md += `source: wispe-research\n`;
    md += `tags:\n  - research\n  - ${research.mode}\n`;
    md += '---\n\n';
    md += `# 🔬 Research: ${research.topic}\n\n`;
    md += `> Modus: **${research.mode}** · Datum: ${dateStr}\n\n`;
    md += research.content + '\n';

    if (research.sources.length > 0) {
      md += '\n---\n\n## Quellen\n\n';
      research.sources.forEach((s, i) => {
        md += `${i + 1}. ${s}\n`;
      });
    }

    const filename = `${research.mode}_${dateStr}_${safeTopic}.md`;
    window.wispeFS.writeNote(`data/research/${filename}`, md).catch(() => {});
  }

  // ═══ SESSION → MARKDOWN ═══
  function _sessionToMarkdown(session) {
    const dateStr = new Date(session.startedAt).toISOString().split('T')[0];
    const timeStr = new Date(session.startedAt).toTimeString().split(' ')[0];

    let md = '---\n';
    md += `title: "Wispe Chat — ${dateStr} ${timeStr}"\n`;
    md += `date: ${dateStr}\n`;
    md += `agent: "${session.agent}"\n`;
    md += `provider: ${session.provider}\n`;
    md += `model: ${session.model}\n`;
    md += `messages: ${session.messages.length}\n`;
    md += `notes: ${session.notes.length}\n`;
    md += `research: ${session.research.length}\n`;
    md += `tags:\n  - chat\n  - wispe\n  - ${session.provider}\n`;
    md += '---\n\n';
    md += `# 💬 Wispe™ Chat — ${dateStr}\n\n`;
    md += `> Agent: ${session.agent} · Provider: ${session.provider} · Model: ${session.model}\n\n`;
    md += '---\n\n';

    session.messages.forEach(msg => {
      const time = new Date(msg.timestamp).toTimeString().split(' ')[0].substring(0, 5);
      const roleLabel = msg.role === 'user' ? '👤 User' : msg.role === 'assistant' ? '🤖 Assistant' : '⚙️ System';
      md += `### ${time} — ${roleLabel}\n\n`;
      md += msg.content + '\n\n';
    });

    // Extrahierte Notizen anhängen
    if (session.notes.length > 0) {
      md += '---\n\n## 📋 Extrahierte Notizen\n\n';
      session.notes.forEach(note => {
        md += `- **[${note.category}]** ${note.content.substring(0, 100)}...\n`;
      });
    }

    // Research anhängen
    if (session.research.length > 0) {
      md += '\n---\n\n## 🔬 Research\n\n';
      session.research.forEach(r => {
        md += `- **[${r.mode}]** ${r.topic}\n`;
      });
    }

    return md;
  }

  // ═══ HISTORY ABRUFEN ═══
  function getHistory(limit = 20) {
    _loadSessions();
    return sessions.slice(-limit).map(s => ({
      id: s.id,
      date: s.startedAt,
      agent: s.agent,
      messageCount: s.messages.length,
      noteCount: s.notes.length,
      researchCount: s.research.length
    }));
  }

  function getSession(id) {
    _loadSessions();
    return sessions.find(s => s.id === id) || null;
  }

  function getCurrentSession() {
    return currentSession;
  }

  // ═══ EXPORT ═══
  function exportCurrentChat() {
    if (!currentSession) return null;
    return _sessionToMarkdown(currentSession);
  }

  // ═══ PERSISTENZ ═══
  function _saveSessions() {
    try {
      // Nur Metadaten + letzte 5 Sessions mit vollem Content
      const toSave = sessions.slice(-MAX_SESSIONS);
      if (currentSession && !toSave.find(s => s.id === currentSession.id)) {
        toSave.push(currentSession);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
      // Storage voll → älteste entfernen
      sessions = sessions.slice(-10);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)); } catch (e2) { /* silent */ }
    }
  }

  function _loadSessions() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) sessions = JSON.parse(saved);
    } catch (e) { sessions = []; }
  }

  // Init
  _loadSessions();

  return {
    startSession, getOrCreateSession, appendMessage,
    extractNote, saveResearch,
    getHistory, getSession, getCurrentSession,
    exportCurrentChat
  };
})();
