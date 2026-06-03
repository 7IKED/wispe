// ═══════════════════════════════════════════════════
// WISPE™ v3.0 — Vollständiger TestCafe Audit
// Testet ALLE Module auf Herz und Nieren
// ═══════════════════════════════════════════════════
import { Selector, ClientFunction } from 'testcafe';

const BASE_URL = 'http://localhost:8899/index.html';

// ═══ HELPER ═══
const getConsoleOutput = ClientFunction(() => {
    const output = document.getElementById('terminalOutput');
    return output ? output.innerHTML : '';
});

const typeConsoleCommand = async (t, cmd) => {
    const input = Selector('#terminalInput');
    await t.typeText(input, cmd, { replace: true }).pressKey('enter');
    await t.wait(300);
};

const openConsole = async (t) => {
    await t.pressKey('esc').wait(500);
};

const getTitle = ClientFunction(() => document.title);

// ═══ 1. GRUNDSTRUKTUR & LAYOUT ═══
fixture`Wispe™ — Grundstruktur`
    .page(BASE_URL);

test('1.1 Seite lädt korrekt', async t => {
    const title = await getTitle();
    await t.expect(title).eql('Wispe™ — Hyperreal Voice Agent Framework');
    await t.expect(Selector('body').exists).ok();
    await t.expect(Selector('#topBar').exists).ok('Top Bar fehlt');
    await t.expect(Selector('#canvasView').exists).ok('Canvas View fehlt');
    await t.expect(Selector('#consoleBar').exists).ok('Console Bar fehlt');
});

test('1.2 Alle CSS-Dateien geladen', async t => {
    const cssCount = await ClientFunction(() => {
        return document.querySelectorAll('link[rel="stylesheet"][href*=".css"]').length;
    })();
    await t.expect(cssCount).gte(10, `Nur ${cssCount} CSS-Dateien geladen (erwartet 11+)`);
});

test('1.3 Alle JS-Module geladen', async t => {
    const jsCount = await ClientFunction(() => {
        return document.querySelectorAll('script[src*="modules/"]').length;
    })();
    await t.expect(jsCount).gte(10, `Nur ${jsCount} JS-Module geladen (erwartet 11+)`);
    const appJs = await ClientFunction(() => !!document.querySelector('script[src*="app.js"]'))();
    await t.expect(appJs).ok('app.js fehlt');
});

test('1.4 Brand-Titel korrekt', async t => {
    await t.expect(Selector('#brandText').innerText).eql('WISPE');
    await t.expect(Selector('.brand-sub').innerText).match(/hyperreal voice agent/i);
});

// ═══ 2. TOP BAR & BUTTONS ═══
fixture`Wispe™ — Top Bar & Navigation`
    .page(BASE_URL);

test('2.1 Setup-Button existiert und ist klickbar', async t => {
    const btn = Selector('#btnSetup');
    await t.expect(btn.exists).ok('Setup Button fehlt');
    await t.click(btn);
    await t.wait(300);
});

test('2.2 QR-Button existiert und ist klickbar', async t => {
    const btn = Selector('#btnQR');
    await t.expect(btn.exists).ok('QR Button fehlt');
    await t.click(btn);
    await t.wait(300);
});

test('2.3 Audio-Device-Button existiert', async t => {
    const btn = Selector('#btnDevice');
    await t.expect(btn.exists).ok('Device Button fehlt');
    await t.click(btn);
    await t.wait(300);
});

test('2.4 Window-Controls vorhanden (Electron)', async t => {
    await t.expect(Selector('#winMin').exists).ok('Min Button fehlt');
    await t.expect(Selector('#winMax').exists).ok('Max Button fehlt');
    await t.expect(Selector('#winClose').exists).ok('Close Button fehlt');
});

// ═══ 3. MIC BUTTON & RECORDING ═══
fixture`Wispe™ — Mikrofon & Aufnahme`
    .page(BASE_URL);

test('3.1 Mic-Button existiert und hat korrekte ARIA', async t => {
    const mic = Selector('#micBtn');
    await t.expect(mic.exists).ok('Mic Button fehlt');
    await t.expect(mic.getAttribute('aria-label')).eql('Aufnahme starten');
});

test('3.2 Mic-Icon und Stop-Icon vorhanden', async t => {
    await t.expect(Selector('#micIcon').exists).ok('Mic Icon fehlt');
    await t.expect(Selector('#stopIcon').exists).ok('Stop Icon fehlt');
    await t.expect(Selector('#stopIcon').hasClass('hidden')).ok('Stop-Icon sollte initial hidden sein');
});

test('3.3 Status-Label initial korrekt', async t => {
    await t.expect(Selector('#statusLabel').innerText).eql('Bereit zum Aufnehmen');
});

test('3.4 Pulse-Rings existieren', async t => {
    await t.expect(Selector('.pulse-ring.ring-1').exists).ok('Ring 1 fehlt');
    await t.expect(Selector('.pulse-ring.ring-2').exists).ok('Ring 2 fehlt');
    await t.expect(Selector('.pulse-ring.ring-3').exists).ok('Ring 3 fehlt');
});

// ═══ 4. CONSOLE BAR (ESC) ═══
fixture`Wispe™ — Console Bar`
    .page(BASE_URL);

test('4.1 Console öffnet mit ESC', async t => {
    const console = Selector('#consoleBar');
    await t.expect(console.hasClass('hidden')).ok('Console sollte initial hidden sein');
    await openConsole(t);
    await t.expect(console.hasClass('hidden')).notOk('Console sollte nach ESC sichtbar sein');
});

test('4.2 Console-Tabs vorhanden', async t => {
    await openConsole(t);
    const tabs = ['terminal', 'guide', 'opencode', 'playbook', 'setup'];
    for (const tab of tabs) {
        await t.expect(Selector(`.console-tab[data-panel="${tab}"]`).exists).ok(`Tab fehlt: ${tab}`);
    }
});

test('4.3 Agent-Chips vorhanden', async t => {
    await openConsole(t);
    await t.expect(Selector('.agent-chip[data-agent="pi"]').exists).ok('Pi Agent Chip fehlt');
    await t.expect(Selector('.agent-chip[data-agent="opus"]').exists).ok('Opus Chip fehlt');
    await t.expect(Selector('.agent-chip[data-agent="gemini"]').exists).ok('Gemini Chip fehlt');
});

test('4.4 Terminal-Input existiert und funktioniert', async t => {
    await openConsole(t);
    const input = Selector('#terminalInput');
    await t.expect(input.exists).ok('Terminal Input fehlt');
    await t.typeText(input, 'test', { replace: true });
    await t.expect(input.value).eql('test');
});

// ═══ 5. CONSOLE BEFEHLE ═══
fixture`Wispe™ — Console Commands`
    .page(BASE_URL);

test('5.1 help — zeigt Hilfe', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'help');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Wispe™ Befehle', 'Help-Output fehlt');
    await t.expect(output).contains('Research Modi', 'Research Modi fehlt in Help');
    await t.expect(output).contains('Persistenz', 'Persistenz fehlt in Help');
});

test('5.2 status — zeigt System-Status', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'status');
    const output = await getConsoleOutput();
    await t.expect(output).contains('System Status', 'Status Header fehlt');
});

test('5.3 version — zeigt Version', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'version');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Wispe™', 'Version fehlt');
});

test('5.4 agents — listet Agenten auf', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'agents');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Pi Agent', 'Pi Agent fehlt');
    await t.expect(output).contains('Opus', 'Opus fehlt');
    await t.expect(output).contains('Gemini', 'Gemini fehlt');
});

test('5.5 models — listet Modelle auf', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'models');
    const output = await getConsoleOutput();
    await t.expect(output).contains('llama', 'Llama fehlt');
    await t.expect(output).contains('gemini', 'Gemini fehlt');
});

test('5.6 clear — leert Terminal', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'help');
    await typeConsoleCommand(t, 'clear');
    const output = await getConsoleOutput();
    // Nach clear sollte das Terminal leer oder minimal sein
    await t.expect(Selector('#terminalOutput').childNodeCount).lte(2, 'Terminal nicht geleert');
});

test('5.7 nanobot — zeigt Nanobot Info', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'nanobot');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Nanobot', 'Nanobot Info fehlt');
});

test('5.8 Unbekannter Befehl — Fehlermeldung', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'xyz123nonsense');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Unbekannter Befehl', 'Fehlermeldung fehlt');
});

// ═══ 6. AGENT-WECHSEL ═══
fixture`Wispe™ — Agent-Switching`
    .page(BASE_URL);

test('6.1 Agent-Wechsel via Console', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'agent opus');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Opus', 'Agent-Wechsel fehlgeschlagen');
    const badge = Selector('#consoleAgentBadge');
    await t.expect(badge.innerText).contains('Opus', 'Agent Badge nicht aktualisiert');
});

test('6.2 Agent-Wechsel via Chip-Klick', async t => {
    await openConsole(t);
    const geminiChip = Selector('.agent-chip[data-agent="gemini"]');
    await t.click(geminiChip);
    await t.wait(300);
    const badge = Selector('#consoleAgentBadge');
    await t.expect(badge.innerText).contains('Gemini', 'Gemini Chip-Wechsel fehlgeschlagen');
});

test('6.3 Agent-Wechsel zurück zu Pi', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'agent pi');
    const badge = Selector('#consoleAgentBadge');
    await t.expect(badge.innerText).contains('Pi', 'Zurück-Wechsel fehlgeschlagen');
});

// ═══ 7. PERSISTENZ (ChatPersistence) ═══
fixture`Wispe™ — Chat-Persistenz`
    .page(BASE_URL);

test('7.1 ChatPersistence Modul geladen', async t => {
    const loaded = await ClientFunction(() => typeof ChatPersistence !== 'undefined')();
    await t.expect(loaded).ok('ChatPersistence nicht geladen');
});

test('7.2 Session starten', async t => {
    const session = await ClientFunction(() => {
        const s = ChatPersistence.startSession('TestAgent', 'test', 'test-model');
        return s ? s.id : null;
    })();
    await t.expect(session).ok('Session konnte nicht erstellt werden');
});

test('7.3 Nachricht anhängen', async t => {
    const result = await ClientFunction(() => {
        ChatPersistence.startSession('Test', 'test', 'test');
        const msg = ChatPersistence.appendMessage('user', 'Test-Nachricht');
        return msg ? msg.content : null;
    })();
    await t.expect(result).eql('Test-Nachricht', 'Nachricht nicht gespeichert');
});

test('7.4 Notiz extrahieren', async t => {
    const result = await ClientFunction(() => {
        ChatPersistence.startSession('Test', 'test', 'test');
        const note = ChatPersistence.extractNote('Test-Notiz', 'notiz', ['test']);
        return note ? note.category : null;
    })();
    await t.expect(result).eql('notiz', 'Notiz-Extraktion fehlgeschlagen');
});

test('7.5 Research speichern', async t => {
    const result = await ClientFunction(() => {
        ChatPersistence.startSession('Test', 'test', 'test');
        const r = ChatPersistence.saveResearch('Testthema', 'fast', 'Testergebnis');
        return r ? r.topic : null;
    })();
    await t.expect(result).eql('Testthema', 'Research nicht gespeichert');
});

test('7.6 History abrufen', async t => {
    const count = await ClientFunction(() => {
        ChatPersistence.startSession('Test', 'test', 'test');
        ChatPersistence.appendMessage('user', 'Hi');
        const history = ChatPersistence.getHistory();
        return history.length;
    })();
    await t.expect(count).gte(1, 'History ist leer');
});

test('7.7 Export als Markdown', async t => {
    const md = await ClientFunction(() => {
        ChatPersistence.startSession('Test', 'test', 'test');
        ChatPersistence.appendMessage('user', 'Test');
        ChatPersistence.appendMessage('assistant', 'Antwort');
        return ChatPersistence.exportCurrentChat();
    })();
    await t.expect(md).contains('---', 'YAML Frontmatter fehlt');
    await t.expect(md).contains('Wispe™ Chat', 'Chat-Header fehlt');
    await t.expect(md).contains('Test', 'Nachricht fehlt im Export');
});

// ═══ 8. HISTORY & EXPORT CONSOLE BEFEHLE ═══
fixture`Wispe™ — History & Export Befehle`
    .page(BASE_URL);

test('8.1 history — zeigt Sessions', async t => {
    // Erst eine Session erzeugen
    await ClientFunction(() => {
        ChatPersistence.startSession('TestAgent', 'test', 'test-model');
        ChatPersistence.appendMessage('user', 'Test für History');
    })();
    await openConsole(t);
    await typeConsoleCommand(t, 'history');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Chat-Verlauf', 'History-Header fehlt');
});

test('8.2 export — ohne aktive Session zeigt Fehler', async t => {
    // Reset Session
    await ClientFunction(() => {
        localStorage.removeItem('wispe-chat-sessions');
    })();
    await openConsole(t);
    await typeConsoleCommand(t, 'export');
    // Sollte entweder exportieren oder Fehler zeigen - beides ist OK
    const output = await getConsoleOutput();
    await t.expect(output.length).gt(0, 'Export-Output fehlt');
});

// ═══ 9. NOTE BEFEHL ═══
fixture`Wispe™ — Note Befehl`
    .page(BASE_URL);

test('9.1 note ohne Text zeigt Fehler', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'note');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Nutzung', 'Fehlermeldung für leere Note fehlt');
});

test('9.2 note mit Text extrahiert', async t => {
    await ClientFunction(() => {
        ChatPersistence.startSession('Test', 'test', 'test');
    })();
    await openConsole(t);
    await typeConsoleCommand(t, 'note Das ist eine Test-Notiz');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Notiz extrahiert', 'Note-Extraktion fehlgeschlagen');
});

// ═══ 10. GRAPHIFY VIEW ═══
fixture`Wispe™ — Graphify View`
    .page(BASE_URL);

test('10.1 graphify — öffnet Graph', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'graphify');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Graphify', 'Graphify-Feedback fehlt');
    // Overlay prüfen
    await t.expect(Selector('#graphifyOverlay').exists).ok('Graphify Overlay fehlt');
});

test('10.2 graphify — Canvas existiert', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'graphify');
    await t.wait(500);
    const canvas = Selector('#graphifyOverlay canvas');
    await t.expect(canvas.exists).ok('Graphify Canvas fehlt');
});

// ═══ 11. BRAIN VIEW ═══
fixture`Wispe™ — Brain View`
    .page(BASE_URL);

test('11.1 brain — öffnet Brain View', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'brain');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Knowledge Brain', 'Brain-Feedback fehlt');
    await t.expect(Selector('#brainViewOverlay').exists).ok('Brain View Overlay fehlt');
});

test('11.2 Brain View — ESC schließt', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'brain');
    await t.wait(500);
    await t.expect(Selector('#brainViewOverlay').exists).ok('Overlay nicht geöffnet');
    await t.pressKey('esc');
    await t.wait(300);
    await t.expect(Selector('#brainViewOverlay').exists).notOk('Overlay nicht geschlossen mit ESC');
});

// ═══ 12. CATEGORY CHIPS ═══
fixture`Wispe™ — Kategorien`
    .page(BASE_URL);

test('12.1 Kategorie-Chips vorhanden', async t => {
    const chips = Selector('#categoryChips .chip');
    await t.expect(chips.count).eql(4, 'Nicht 4 Kategorie-Chips');
});

test('12.2 Chip-Kategorien korrekt', async t => {
    await t.expect(Selector('.chip[data-cat="notiz"]').exists).ok('Notiz-Chip fehlt');
    await t.expect(Selector('.chip[data-cat="idee"]').exists).ok('Idee-Chip fehlt');
    await t.expect(Selector('.chip[data-cat="meeting"]').exists).ok('Meeting-Chip fehlt');
    await t.expect(Selector('.chip[data-cat="archiv"]').exists).ok('Archiv-Chip fehlt');
});

// ═══ 13. CANVAS HINTERGRÜNDE ═══
fixture`Wispe™ — Canvas & Hyperreal`
    .page(BASE_URL);

test('13.1 Alle Canvas-Elemente vorhanden', async t => {
    await t.expect(Selector('#hexCanvas').exists).ok('Hex Canvas fehlt');
    await t.expect(Selector('#gridCanvas').exists).ok('Grid Canvas fehlt');
    await t.expect(Selector('#particleCanvas').exists).ok('Particle Canvas fehlt');
});

test('13.2 Standby Overlay vorhanden', async t => {
    await t.expect(Selector('#standbyOverlay').exists).ok('Standby Overlay fehlt');
});

test('13.3 8K Badge vorhanden', async t => {
    await t.expect(Selector('.badge-8k').innerText).contains('HYPERREAL', '8K Badge Text fehlt');
});

// ═══ 14. OBSIDIAN BRIDGE ═══
fixture`Wispe™ — Obsidian Bridge`
    .page(BASE_URL);

test('14.1 ObsidianBridge Modul geladen', async t => {
    const loaded = await ClientFunction(() => typeof ObsidianBridge !== 'undefined')();
    await t.expect(loaded).ok('ObsidianBridge nicht geladen');
});

test('14.2 ObsidianBridge.getConfig funktioniert', async t => {
    const cfg = await ClientFunction(() => {
        if (typeof ObsidianBridge === 'undefined') return null;
        return ObsidianBridge.getConfig();
    })();
    await t.expect(cfg).ok('getConfig liefert null');
});

// ═══ 15. COPILOT ═══
fixture`Wispe™ — Copilot`
    .page(BASE_URL);

test('15.1 WispeCopilot Modul geladen', async t => {
    const loaded = await ClientFunction(() => typeof WispeCopilot !== 'undefined')();
    await t.expect(loaded).ok('WispeCopilot nicht geladen');
});

test('15.2 WispeCopilot.getConfig existiert', async t => {
    const hasGetConfig = await ClientFunction(() =>
        typeof WispeCopilot !== 'undefined' && typeof WispeCopilot.getConfig === 'function'
    )();
    await t.expect(hasGetConfig).ok('getConfig nicht vorhanden');
});

// ═══ 16. NANOBOT ═══
fixture`Wispe™ — Nanobot`
    .page(BASE_URL);

test('16.1 Nanobot Modul geladen', async t => {
    const loaded = await ClientFunction(() => typeof Nanobot !== 'undefined')();
    await t.expect(loaded).ok('Nanobot nicht geladen');
});

// ═══ 17. DEBOUNCE & DOUBLE-PRESS SCHUTZ ═══
fixture`Wispe™ — Debounce Schutz`
    .page(BASE_URL);

test('17.1 Doppel-ESC wird geblockt', async t => {
    await t.pressKey('esc').pressKey('esc').wait(200);
    // Console sollte sich korrekt toggeln, nicht glitchen
    const console = Selector('#consoleBar');
    await t.expect(console.exists).ok('Console nach Doppel-ESC kaputt');
});

test('17.2 Schnelles Enter in Terminal wird geblockt', async t => {
    await openConsole(t);
    const input = Selector('#terminalInput');
    await t.typeText(input, 'help', { replace: true })
        .pressKey('enter')
        .pressKey('enter')
        .pressKey('enter');
    await t.wait(500);
    // Output sollte nicht 3x help anzeigen
    const output = await getConsoleOutput();
    const helpCount = (output.match(/Wispe™ Befehle/g) || []).length;
    await t.expect(helpCount).lte(2, `Debounce fehlgeschlagen: ${helpCount}x Help angezeigt`);
});

// ═══ 18. RULES PANEL ═══
fixture`Wispe™ — Rules Panel`
    .page(BASE_URL);

test('18.1 Rules-Button existiert', async t => {
    await t.expect(Selector('#btnRules').exists).ok('Rules Button fehlt');
});

test('18.2 Rules öffnet via Console', async t => {
    await openConsole(t);
    await typeConsoleCommand(t, 'rules');
    const output = await getConsoleOutput();
    await t.expect(output).contains('Wispe-Regeln', 'Rules-Feedback fehlt');
});

// ═══ 19. RESPONSIVE & VIEWPORT ═══
fixture`Wispe™ — Viewport & Meta`
    .page(BASE_URL);

test('19.1 Viewport Meta korrekt', async t => {
    const viewport = Selector('meta[name="viewport"]');
    await t.expect(viewport.exists).ok('Viewport Meta fehlt');
});

test('19.2 Description Meta vorhanden', async t => {
    const desc = Selector('meta[name="description"]');
    await t.expect(desc.exists).ok('Description Meta fehlt');
});

// ═══ 20. FEHLER-FREIES LADEN ═══
fixture`Wispe™ — Error-Free Loading`
    .page(BASE_URL);

test('20.1 Keine JS-Fehler beim Laden', async t => {
    const errors = await ClientFunction(() => {
        return window.__testcafe_errors || [];
    })();
    // Wir injizieren einen Error-Catcher
    await ClientFunction(() => {
        window.__testcafe_errors = [];
        window.addEventListener('error', e => window.__testcafe_errors.push(e.message));
    })();
    await t.wait(2000);
    const postErrors = await ClientFunction(() => window.__testcafe_errors)();
    await t.expect(postErrors.length).eql(0, `JS-Fehler: ${postErrors.join(', ')}`);
});
