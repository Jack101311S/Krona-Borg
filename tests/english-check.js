// Verifies that all player-facing HTML and JS strings are in English (Crown & Keep)
// with no leftover Swedish characters/words, and that all modified JS files parse cleanly.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
let failures = 0;

function check(label, ok, detail = '') {
  if (ok) console.log('OK   ' + label);
  else {
    failures++;
    console.error('FAIL ' + label + (detail ? ': ' + detail : ''));
  }
}

function listJs(dir) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full)
    .filter(f => f.endsWith('.js'))
    .map(f => path.join(dir, f));
}

function extractStringLiterals(code) {
  const out = [];
  let line = 1;
  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && code[i + 1] === '/') {
      while (i < n && code[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      const q = c;
      const startLine = line;
      let text = '';
      i++;
      while (i < n && code[i] !== q) {
        if (code[i] === '\\') {
          text += code[i] + (code[i + 1] || '');
          if (code[i + 1] === '\n') line++;
          i += 2;
          continue;
        }
        if (code[i] === '\n') line++;
        text += code[i];
        i++;
      }
      i++;
      out.push({ line: startLine, text });
      continue;
    }
    i++;
  }
  return out;
}

// 1. index.html and bot.html
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const botHtml = fs.readFileSync(path.join(root, 'bot.html'), 'utf8');

check('index.html has <html lang="en">', /<html\s+lang="en">/i.test(indexHtml));
check('index.html has <title>Crown &amp; Keep</title>', /<title>Crown &amp; Keep<\/title>/.test(indexHtml));
check('bot.html has <html lang="en">', /<html\s+lang="en">/i.test(botHtml));

function stripHtmlCommentsAndScripts(html) {
  const noComments = html.replace(/<!--[\s\S]*?-->/g, '');
  // Keep inline script string literals separately checked, strip script bodies for visible HTML check
  return noComments.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

const htmlSweRe = /[åäöÅÄÖ]|Krona &amp; Borg|Krona & Borg|Vitaliebröderna|\b(Bygg|Avbryt|Stäng|Sommar|Vinter|Höst|Skatt)\b/;
for (const [name, html] of [['index.html', indexHtml], ['bot.html', botHtml]]) {
  const visible = stripHtmlCommentsAndScripts(html);
  const m = visible.match(htmlSweRe);
  check(name + ' visible HTML has no Swedish text', !m, m ? 'matched ' + JSON.stringify(m[0]) : '');
  // Check inline scripts in HTML too
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]);
  const badInline = [];
  for (const sc of scripts) {
    for (const s of extractStringLiterals(sc)) {
      if (/[åäöÅÄÖ]|Krona & Borg|Vitaliebröderna/.test(s.text)) badInline.push(s.text.slice(0, 60));
    }
  }
  check(name + ' inline scripts have no Swedish strings', badInline.length === 0, badInline.join('; '));
}

// 2. JS files in js/ui, js/net, js/bot, js/rules, and js/view3d/camera.js
const jsTargets = [
  ...listJs('js/ui'),
  ...listJs('js/net'),
  ...listJs('js/bot'),
  ...listJs('js/rules'),
  'js/view3d/camera.js',
];

const sweUiRe = /Krona & Borg|Vitaliebröderna|\b(Bygg|Avbryt|Stäng|Sommar|Vinter|Höst|Skatt)\b/;
const sweCharsHits = [];
const sweWordHits = [];
const emDashHits = [];
const syntaxFails = [];

for (const rel of jsTargets) {
  const full = path.join(root, rel);
  const code = fs.readFileSync(full, 'utf8');
  try {
    execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
  } catch (e) {
    syntaxFails.push(rel + ': ' + (e.stderr ? e.stderr.toString().trim() : e.message));
  }
  for (const s of extractStringLiterals(code)) {
    if (/[åäöÅÄÖ]/.test(s.text)) {
      sweCharsHits.push(rel + ':' + s.line + ' ' + JSON.stringify(s.text.slice(0, 80)));
    }
    if (sweUiRe.test(s.text)) {
      sweWordHits.push(rel + ':' + s.line + ' ' + JSON.stringify(s.text.slice(0, 80)));
    }
    if (s.text.includes('—')) {
      emDashHits.push(rel + ':' + s.line + ' ' + JSON.stringify(s.text.slice(0, 80)));
    }
  }
}

check('all checked JS files pass node --check', syntaxFails.length === 0, syntaxFails.join('; '));
check('zero åäöÅÄÖ in non-comment JS string literals', sweCharsHits.length === 0, sweCharsHits.slice(0, 20).join(' | '));
check('zero leftover Swedish UI words in JS string literals', sweWordHits.length === 0, sweWordHits.slice(0, 20).join(' | '));
check('zero em-dashes (—) in JS string literals', emDashHits.length === 0, emDashHits.slice(0, 20).join(' | '));

console.log(failures ? `\n${failures} failure(s)` : '\nAll English checks passed');
process.exit(failures ? 1 : 0);
