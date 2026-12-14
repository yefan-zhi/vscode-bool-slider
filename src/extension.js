'use strict';
// Bool Slider: shows configured word pairs (default true/false, True/False) as an
// iPhone-style switch. Click a switch to flip the word in the file.
const vscode = require('vscode');
const { DEFAULT_PAIRS, buildMatcher, findToggles } = require('./matcher');

const MAX_SIZE = 2 * 1024 * 1024;
let deco = {};
let matchers = {};             // mode -> matcher
let paused = false;              // "Show raw text" toggle, per session
const itemsByDoc = new Map();    // uri -> toggles
let panel = null;

function cfg() { return vscode.workspace.getConfiguration('boolSlider'); }

// VS Code draws the icon as CSS `content: url(...)`, i.e. at the SVG's own pixel size,
// so the SVG itself is sized from the editor font size.
function svg(on, dark, w = 48, h = 26) {
  const track = on ? '#34C759' : '#FF3B30';
  const cx = on ? 35 : 13;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 48 26">` +
    `<rect x="0.5" y="0.5" width="47" height="25" rx="12.5" fill="${track}"/>` +
    `<circle cx="${cx}" cy="13" r="10.5" fill="#fff" stroke="rgba(0,0,0,0.15)" stroke-width="0.6"/></svg>`;
}
function svgUri(on, dark, w, h) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg(on, dark, w, h)); }
function isDark() {
  const k = vscode.window.activeColorTheme.kind;
  return k === vscode.ColorThemeKind.Dark || k === vscode.ColorThemeKind.HighContrast;
}

function rebuild() {
  for (const t of Object.values(deco)) t.dispose();
  const width = Math.max(1, Math.min(10, Number(cfg().get('width', 3)) || 3));
  const height = Math.max(0.4, Math.min(2, Number(cfg().get('height', 1)) || 1));
  const dark = isDark();
  const fontSize = Number(vscode.workspace.getConfiguration('editor').get('fontSize', 12)) || 12;
  const boxW = Math.round(width * fontSize * 0.6);   // ~ `width` monospace characters
  const boxH = Math.round(height * fontSize);
  // keep the switch shape (48:26) inside the box
  const h = Math.max(4, Math.min(boxH, Math.round(boxW * 26 / 48))), w = Math.round(h * 48 / 26);
  for (const on of [true, false]) {
    deco[on] = vscode.window.createTextEditorDecorationType({
      textDecoration: 'none; display: none;', // hide the word, keep it in the file
      before: {
        contentIconPath: vscode.Uri.parse(svgUri(on, dark, w, h)),
        width: `${Math.max(boxW, w)}px`,
        textDecoration: 'none; cursor: pointer; vertical-align: middle; text-align: center;',
      },
    });
  }
  const pairs = cfg().get('pairs', DEFAULT_PAIRS);
  matchers = {};
  for (const mode of ['definition', 'value', 'anywhere']) matchers[mode] = buildMatcher(pairs, mode);
}

function modeFor(doc) {
  const per = cfg().get('languageMatch', {}) || {};
  const m = per[doc.languageId] || cfg().get('match', 'value');
  return matchers[m] !== undefined ? m : 'value';
}

function active(doc) {
  if (paused || !cfg().get('enabled', true) || !matchers[modeFor(doc)]) return false;
  if (doc.uri.scheme === 'output' || doc.getText().length > MAX_SIZE) return false;
  const langs = cfg().get('languages', ['*']);
  const excl = cfg().get('excludeLanguages', []);
  if (excl.includes(doc.languageId)) return false;
  return langs.includes('*') || langs.includes(doc.languageId);
}

function refresh(editor) {
  if (!editor) return;
  const doc = editor.document;
  let items = [];
  if (active(doc)) items = findToggles(doc.getText(), matchers[modeFor(doc)]);
  itemsByDoc.set(doc.uri.toString(), items);
  const r = i => new vscode.Range(i.line, i.start, i.line, i.end);
  editor.setDecorations(deco[true], items.filter(i => i.on).map(r));
  editor.setDecorations(deco[false], items.filter(i => !i.on).map(r));
}
function refreshAll() { for (const e of vscode.window.visibleTextEditors) refresh(e); }

function onSelect(e) {
  if (e.kind !== vscode.TextEditorSelectionChangeKind.Mouse) return;
  if (e.selections.length !== 1 || !e.selections[0].isEmpty) return;
  const editor = e.textEditor, doc = editor.document, pos = e.selections[0].active;
  const hit = (itemsByDoc.get(doc.uri.toString()) || [])
    .find(i => i.line === pos.line && pos.character >= i.start && pos.character <= i.end);
  if (!hit) return;
  const range = new vscode.Range(hit.line, hit.start, hit.line, hit.end);
  editor.edit(b => b.replace(range, hit.other)).then(ok => {
    if (!ok) return;
    const end = doc.lineAt(hit.line).range.end; // park cursor so the next click registers
    editor.selection = new vscode.Selection(end, end);
    if (cfg().get('saveOnToggle', false)) doc.save();
  });
}

// ---------- management panel ----------
function state() {
  const c = cfg();
  return {
    enabled: c.get('enabled', true),
    pairs: c.get('pairs', DEFAULT_PAIRS),
    match: c.get('match', 'value'),
    languageMatch: Object.entries(c.get('languageMatch', {}) || {}).map(([k, v]) => `${k}=${v}`).join(', '),
    languages: c.get('languages', ['*']).join(', '),
    excludeLanguages: c.get('excludeLanguages', []).join(', '),
    width: c.get('width', 3),
    height: c.get('height', 1),
    saveOnToggle: c.get('saveOnToggle', false),
    on: svgUri(true, isDark()), off: svgUri(false, isDark()),
  };
}

function openPanel(ctx) {
  if (panel) { panel.reveal(); return; }
  panel = vscode.window.createWebviewPanel('boolSlider', 'Bool Slider', vscode.ViewColumn.Active,
    { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(ctx.extensionUri, 'media')] });
  const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const js = panel.webview.asWebviewUri(vscode.Uri.joinPath(ctx.extensionUri, 'media', 'panel.js'));
  const css = panel.webview.asWebviewUri(vscode.Uri.joinPath(ctx.extensionUri, 'media', 'panel.css'));
  panel.webview.html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src ${panel.webview.cspSource}; script-src 'nonce-${nonce}';">
<link rel="stylesheet" href="${css}"></head><body><main id="app"></main>
<script nonce="${nonce}" src="${js}"></script></body></html>`;
  panel.webview.onDidReceiveMessage(async msg => {
    if (msg.type === 'ready') panel.webview.postMessage({ type: 'state', state: state() });
    if (msg.type === 'save') {
      const c = cfg(), G = vscode.ConfigurationTarget.Global, s = msg.state;
      const list = t => t.split(',').map(x => x.trim()).filter(Boolean);
      await c.update('enabled', !!s.enabled, G);
      await c.update('pairs', s.pairs.filter(p => p.off.trim() && p.on.trim()), G);
      const modes = ['definition', 'value', 'anywhere'];
      await c.update('match', modes.includes(s.match) ? s.match : 'value', G);
      const per = {};
      for (const kv of list(s.languageMatch)) {
        const [k, v] = kv.split('=').map(x => x.trim());
        if (k && modes.includes(v)) per[k] = v;
      }
      await c.update('languageMatch', per, G);
      await c.update('languages', list(s.languages).length ? list(s.languages) : ['*'], G);
      await c.update('excludeLanguages', list(s.excludeLanguages), G);
      await c.update('width', Number(s.width) || 3, G);
      await c.update('height', Number(s.height) || 1, G);
      await c.update('saveOnToggle', !!s.saveOnToggle, G);
      vscode.window.setStatusBarMessage('Bool Slider: saved', 2000);
    }
    if (msg.type === 'reset') {
      for (const k of ['enabled', 'pairs', 'match', 'languageMatch', 'languages', 'excludeLanguages', 'width', 'height', 'saveOnToggle'])
        await cfg().update(k, undefined, vscode.ConfigurationTarget.Global);
    }
    if (msg.type === 'json') vscode.commands.executeCommand('workbench.action.openSettings', 'boolSlider');
  });
  panel.onDidDispose(() => { panel = null; });
}

function activate(ctx) {
  rebuild();
  ctx.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(refresh),
    vscode.window.onDidChangeVisibleTextEditors(refreshAll),
    vscode.workspace.onDidChangeTextDocument(ev => {
      for (const ed of vscode.window.visibleTextEditors) if (ed.document === ev.document) refresh(ed);
    }),
    vscode.window.onDidChangeTextEditorSelection(onSelect),
    vscode.window.onDidChangeActiveColorTheme(() => { rebuild(); refreshAll(); }),
    vscode.workspace.onDidChangeConfiguration(ev => {
      if (!ev.affectsConfiguration('boolSlider') && !ev.affectsConfiguration('editor.fontSize')) return;
      rebuild(); refreshAll();
      if (panel) panel.webview.postMessage({ type: 'state', state: state() });
    }),
    vscode.commands.registerCommand('boolSlider.manage', () => openPanel(ctx)),
    vscode.commands.registerCommand('boolSlider.toggleRaw', () => { paused = !paused; refreshAll(); }),
    { dispose: () => { for (const t of Object.values(deco)) t.dispose(); } },
  );
  refreshAll();
}

module.exports = { activate, deactivate() {} };
