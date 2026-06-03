// ═══════════════════════════════════════════
// OBSIDIAN.JS — Vault Integration
// Auto-Export, Frontmatter, Wikilinks
// ═══════════════════════════════════════════

const ObsidianBridge = (() => {
  const STORAGE_KEY = 'wispe-obsidian-config';

  // Default Config
  const defaults = {
    vaultPath: '',
    autoExport: true,
    folderMap: {
      notiz: '01_Notizen',
      idee: '02_Ideen',
      meeting: '03_Meetings',
      archiv: '04_Archiv'
    },
    addFrontmatter: true,
    addWikilinks: true,
    dailyNotesIntegration: false
  };

  let config = { ...defaults };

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

  function getConfig() { return config; }

  // ═══ NOTE EXPORT ═══
  async function exportNote(transcript, category, metadata = {}) {
    if (!config.vaultPath || !config.autoExport) {
      console.log('[Obsidian] Export übersprungen — Vault nicht konfiguriert oder deaktiviert');
      return null;
    }

    // Prüfe Electron-Bridge
    if (!window.wispeFS) {
      console.warn('[Obsidian] Filesystem-Bridge nicht verfügbar (Browser-Modus)');
      return _browserFallback(transcript, category, metadata);
    }

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
    const folder = config.folderMap[category] || '05_Sonstiges';
    const filename = `${dateStr}_${timeStr}_${category}.md`;
    const filePath = `${config.vaultPath}/${folder}/${filename}`;

    let content = '';

    // YAML Frontmatter
    if (config.addFrontmatter) {
      content += '---\n';
      content += `date: ${dateStr}\n`;
      content += `time: "${now.toTimeString().split(' ')[0]}"\n`;
      content += `category: ${category}\n`;
      content += `duration: ${metadata.duration || 0}\n`;
      content += `speaker: "${metadata.speaker || 'unbekannt'}"\n`;
      content += `device: "${metadata.device || 'desktop'}"\n`;
      content += `confidence: ${metadata.confidence || 1.0}\n`;
      content += `source: wispe\n`;
      content += `tags:\n  - wispe\n  - ${category}\n`;
      if (metadata.tags) metadata.tags.forEach(t => { content += `  - ${t}\n`; });
      content += '---\n\n';
    }

    // Titel
    const catIcons = { notiz: '📋', idee: '💡', meeting: '🎙️', archiv: '📦' };
    content += `# ${catIcons[category] || '📝'} ${category.charAt(0).toUpperCase() + category.slice(1)}\n\n`;

    // Wikilinks
    if (config.addWikilinks) {
      content += `> Erstellt von [[Wispe™]] am [[${dateStr}]]\n\n`;
    }

    // Transkript
    content += transcript + '\n';

    // Keywords als Tags
    if (metadata.keywords && metadata.keywords.length > 0) {
      content += '\n---\n\n## Tags\n';
      metadata.keywords.forEach(k => { content += `#${k.replace(/\s/g, '-')} `; });
      content += '\n';
    }

    try {
      const result = await window.wispeFS.writeNote(filePath, content);
      if (result.success) {
        console.log(`[Obsidian] ✅ Exportiert: ${filePath}`);
        _notify(`${catIcons[category]} Notiz gespeichert`, filename);
        return filePath;
      } else {
        console.error(`[Obsidian] ❌ Fehler: ${result.error}`);
        return null;
      }
    } catch (err) {
      console.error('[Obsidian] Export-Fehler:', err);
      return null;
    }
  }

  // Browser Fallback: localStorage
  function _browserFallback(transcript, category, metadata) {
    const key = `wispe-note-${Date.now()}`;
    const note = { transcript, category, metadata, date: new Date().toISOString() };
    localStorage.setItem(key, JSON.stringify(note));
    console.log(`[Obsidian] Browser-Fallback: ${key}`);
    return key;
  }

  // System Notification
  function _notify(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '🧠' });
    }
  }

  // ═══ VAULT BROWSER ═══
  async function selectVault() {
    if (window.wispeFS) {
      const path = await window.wispeFS.selectVault();
      if (path) {
        saveConfig({ vaultPath: path });
        return path;
      }
    }
    return null;
  }

  async function listNotes(category) {
    if (!config.vaultPath || !window.wispeFS) return [];
    const folder = config.folderMap[category] || '';
    const dirPath = folder ? `${config.vaultPath}/${folder}` : config.vaultPath;
    const result = await window.wispeFS.listNotes(dirPath);
    return result.success ? result.files : [];
  }

  async function readNote(filePath) {
    if (!window.wispeFS) return null;
    const result = await window.wispeFS.readNote(filePath);
    return result.success ? result.content : null;
  }

  // ═══ DAILY NOTES ═══
  async function appendToDailyNote(text) {
    if (!config.vaultPath || !config.dailyNotesIntegration || !window.wispeFS) return;
    const dateStr = new Date().toISOString().split('T')[0];
    const dailyPath = `${config.vaultPath}/Daily Notes/${dateStr}.md`;
    const existing = await readNote(dailyPath);
    const append = existing
      ? existing + `\n\n## Wispe Notiz (${new Date().toTimeString().split(' ')[0]})\n${text}\n`
      : `# ${dateStr}\n\n## Wispe Notiz (${new Date().toTimeString().split(' ')[0]})\n${text}\n`;
    await window.wispeFS.writeNote(dailyPath, append);
  }

  // ═══ SETUP UI ═══
  function renderSetupSection() {
    return `
      <section class="setup-section">
        <div class="section-head" data-toggle="obsidian">
          <span class="sec-icon">🧠</span>
          <span class="sec-title">Obsidian Vault</span>
          <span class="sec-status" id="obsidianStatus">${config.vaultPath ? 'Verbunden' : 'Nicht konfiguriert'}</span>
          <span class="sec-chevron">›</span>
        </div>
        <div class="section-body collapsed" id="bodyObsidian">
          <div class="field-group">
            <label>Vault-Pfad</label>
            <div style="display:flex;gap:8px">
              <input type="text" id="obsidianVaultPath" value="${config.vaultPath}" placeholder="C:/Users/BAZE²/Documents/ai-wiki" spellcheck="false" style="flex:1">
              <button class="btn-secondary" id="btnObsidianBrowse" style="white-space:nowrap">📁 Browse</button>
            </div>
          </div>
          <div class="agent-grid" style="margin-top:12px">
            <div class="agent-card">
              <div class="agent-name">📤 Auto-Export</div>
              <div class="agent-desc">Aufnahmen → .md Dateien</div>
              <label class="switch"><input type="checkbox" id="obsidianAutoExport" ${config.autoExport ? 'checked' : ''}><span class="slider"></span></label>
            </div>
            <div class="agent-card">
              <div class="agent-name">📝 Frontmatter</div>
              <div class="agent-desc">YAML Metadaten</div>
              <label class="switch"><input type="checkbox" id="obsidianFrontmatter" ${config.addFrontmatter ? 'checked' : ''}><span class="slider"></span></label>
            </div>
            <div class="agent-card">
              <div class="agent-name">🔗 Wikilinks</div>
              <div class="agent-desc">[[Verknüpfungen]]</div>
              <label class="switch"><input type="checkbox" id="obsidianWikilinks" ${config.addWikilinks ? 'checked' : ''}><span class="slider"></span></label>
            </div>
            <div class="agent-card">
              <div class="agent-name">📅 Daily Notes</div>
              <div class="agent-desc">In Tagesnotiz anhängen</div>
              <label class="switch"><input type="checkbox" id="obsidianDaily" ${config.dailyNotesIntegration ? 'checked' : ''}><span class="slider"></span></label>
            </div>
          </div>
          <div class="pro-tips" style="margin-top:12px">
            <h4>📂 Ordner-Mapping</h4>
            <div class="tip-card">
              <pre><code>📋 Notiz   → ${config.folderMap.notiz}/
💡 Idee    → ${config.folderMap.idee}/
🎙️ Meeting → ${config.folderMap.meeting}/
📦 Archiv  → ${config.folderMap.archiv}/</code></pre>
            </div>
          </div>
          <div class="field-actions" style="margin-top:12px">
            <button class="btn-primary" id="btnObsidianSave">💾 Speichern</button>
            <button class="btn-secondary" id="btnObsidianTest">🧪 Test-Export</button>
          </div>
        </div>
      </section>
    `;
  }

  function bindSetupEvents() {
    document.getElementById('btnObsidianBrowse')?.addEventListener('click', async () => {
      const path = await selectVault();
      if (path) document.getElementById('obsidianVaultPath').value = path;
    });

    document.getElementById('btnObsidianSave')?.addEventListener('click', () => {
      saveConfig({
        vaultPath: document.getElementById('obsidianVaultPath')?.value || '',
        autoExport: document.getElementById('obsidianAutoExport')?.checked ?? true,
        addFrontmatter: document.getElementById('obsidianFrontmatter')?.checked ?? true,
        addWikilinks: document.getElementById('obsidianWikilinks')?.checked ?? true,
        dailyNotesIntegration: document.getElementById('obsidianDaily')?.checked ?? false
      });
      const status = document.getElementById('obsidianStatus');
      if (status) status.textContent = config.vaultPath ? 'Verbunden' : 'Nicht konfiguriert';
    });

    document.getElementById('btnObsidianTest')?.addEventListener('click', async () => {
      const result = await exportNote(
        'Dies ist ein Wispe™ Test-Export.\n\nWenn du diese Datei siehst, funktioniert die Obsidian-Anbindung! 🎉',
        'notiz',
        { duration: 5, speaker: 'Wispe Test', device: 'desktop', confidence: 1.0, tags: ['test'] }
      );
      alert(result ? `✅ Test-Export erfolgreich!\n${result}` : '❌ Export fehlgeschlagen — Vault-Pfad prüfen');
    });
  }

  // Init
  loadConfig();

  return {
    exportNote, selectVault, listNotes, readNote, appendToDailyNote,
    getConfig, saveConfig, loadConfig, renderSetupSection, bindSetupEvents
  };
})();
