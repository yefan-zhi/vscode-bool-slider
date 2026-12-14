// Webview script for the Bool Slider management panel.
(function () {
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  let s = null;

  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'value') e[k] = v;
      else e.setAttribute(k, v);
    }
    for (const c of kids) e.append(c);
    return e;
  };
  const sw = on => el('img', { src: on ? s.on : s.off, class: 'sw', alt: on ? 'on' : 'off' });

  function render() {
    app.textContent = '';
    app.append(
      el('h1', {}, 'Bool Slider'),
      el('p', { class: 'hint' }, 'Words in each pair are shown as a switch in the editor. Click a switch to flip the word. ',
        'Each pair: the first word is shown as off, the second as on.'),
      el('label', { class: 'row' }, el('input', { type: 'checkbox', checked: s.enabled, onchange: e => { s.enabled = e.target.checked; } }), ' Enabled'),

      el('h2', {}, 'Word pairs'),
      el('table', {},
        el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', {}, 'Off word'), el('th', {}, ''), el('th', {}, 'On word'), el('th', {}, ''))),
        el('tbody', {}, ...s.pairs.map((p, i) => el('tr', {},
          el('td', {}, sw(false)),
          el('td', {}, el('input', { type: 'text', value: p.off, oninput: e => { p.off = e.target.value; } })),
          el('td', {}, sw(true)),
          el('td', {}, el('input', { type: 'text', value: p.on, oninput: e => { p.on = e.target.value; } })),
          el('td', {}, el('button', { class: 'secondary', title: 'Remove', onclick: () => { s.pairs.splice(i, 1); render(); } }, '✕')),
        )))),
      el('button', { class: 'secondary', onclick: () => { s.pairs.push({ off: '', on: '' }); render(); } }, '+ Add pair'),

      el('h2', {}, 'Where'),
      el('p', { class: 'hint' }, 'Default:'),
      el('label', { class: 'row' }, el('input', { type: 'radio', name: 'm', checked: s.match === 'definition', onchange: () => { s.match = 'definition'; } }),
        ' Only variable definitions on their own line   (#let x = true, const x = false;, X = True)'),
      el('label', { class: 'row' }, el('input', { type: 'radio', name: 'm', checked: s.match === 'value', onchange: () => { s.match = 'value'; } }),
        ' Any value: after = : ( , [   (x = true, "a": false, f(true))'),
      el('label', { class: 'row' }, el('input', { type: 'radio', name: 'm', checked: s.match === 'anywhere', onchange: () => { s.match = 'anywhere'; } }),
        ' Anywhere the whole word appears'),
      el('label', { class: 'field' }, 'Per language (language=definition|value|anywhere, comma separated) ',
        el('input', { type: 'text', value: s.languageMatch, oninput: e => { s.languageMatch = e.target.value; } })),
      el('label', { class: 'field' }, 'Languages (ids, comma separated, * = all) ',
        el('input', { type: 'text', value: s.languages, oninput: e => { s.languages = e.target.value; } })),
      el('label', { class: 'field' }, 'Excluded languages ',
        el('input', { type: 'text', value: s.excludeLanguages, oninput: e => { s.excludeLanguages = e.target.value; } })),

      el('h2', {}, 'Look and behaviour'),
      el('label', { class: 'field' }, 'Switch width (characters) ',
        el('input', { type: 'number', min: 1, max: 10, step: 0.5, value: s.width, oninput: e => { s.width = e.target.value; } })),
      el('label', { class: 'field' }, 'Switch height (× font size) ',
        el('input', { type: 'number', min: 0.4, max: 2, step: 0.05, value: s.height, oninput: e => { s.height = e.target.value; } })),
      el('label', { class: 'row' }, el('input', { type: 'checkbox', checked: s.saveOnToggle, onchange: e => { s.saveOnToggle = e.target.checked; } }), ' Save the file after each toggle'),

      el('div', { class: 'actions' },
        el('button', { onclick: () => vscode.postMessage({ type: 'save', state: s }) }, 'Save'),
        el('button', { class: 'secondary', onclick: () => vscode.postMessage({ type: 'reset' }) }, 'Reset to defaults'),
        el('button', { class: 'secondary', onclick: () => vscode.postMessage({ type: 'json' }) }, 'Open in Settings')),
    );
  }

  window.addEventListener('message', e => {
    if (e.data.type === 'state') { s = e.data.state; s.pairs = s.pairs.map(p => ({ off: p.off, on: p.on })); render(); }
  });
  vscode.postMessage({ type: 'ready' });
})();
