// CONTROLLO COLLISIONI DI CLASSI CSS (da lanciare dopo ogni modifica: `NODE_PATH=/tmp/fc5-pp/node_modules node tools/check_classes.js`)
// Perche': il 22/12 la nuova sezione Societa' aveva una regola `.soc{...}`, ma «soc» era gia' la classe dei pulsanti nei box in
// fondo alla home -> i box hanno preso sfondo e margini della sezione. Qui si apre ogni pagina nel browser (anche il contenuto
// creato dal JavaScript), si guarda in quali sezioni compare ogni classe e si segnalano le regole CSS NON legate a una sezione
// (che iniziano con .classe) la cui classe compare in piu' sezioni senza essere un componente condiviso dichiarato in
// tools/classi-condivise.txt. Regola per il CSS nuovo: le regole di una sezione stanno sotto il suo id (#societa .x).
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path');
const shared = new Set(fs.readFileSync(path.join(__dirname, 'classi-condivise.txt'), 'utf8').split(/\s+/).filter(x => x && !x.startsWith('#')));
const BASE = process.env.BASE || 'http://127.0.0.1:8767/'; // si puo' controllare anche una copia: BASE=http://127.0.0.1:8769/<cartella>/
const pages = ['index.html', 'calendario.html', 'sponsor.html?s=bigmat', 'club.html'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const owners = {}, rules = {};
  for (const pg of pages) {
    const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
    await p.goto(BASE + pg, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 1500));
    const r = await p.evaluate(pgName => {
      const own = {};
      document.querySelectorAll('[class]').forEach(el => {
        const o = el.closest('main > section, main > .duo > section, body > header, body > footer, .menu');
        const who = pgName.split('?')[0] + ':' + (o ? (o.id || o.className.split(' ')[0]) : el.closest('main') ? 'main' : 'body');
        (typeof el.className === 'string' ? el.className : el.getAttribute('class') || '').split(/\s+/).filter(Boolean).forEach(c => { (own[c] ||= []).includes(who) || own[c].push(who); });
      });
      const rl = {};
      const walk = list => { for (const ru of list) { if (ru.cssRules && !ru.selectorText) walk(ru.cssRules); if (!ru.selectorText) continue;
        for (const sel of ru.selectorText.split(',')) { const s = sel.trim(); const m = /^\.([\w-]+)/.exec(s); if (m) (rl[m[1]] ||= new Set()).add(s); } } };
      for (const sh of document.styleSheets) { try { if (/site\.css/.test(sh.href || '')) walk(sh.cssRules); } catch (_) {} }
      return { own, rl: Object.fromEntries(Object.entries(rl).map(([k, v]) => [k, [...v]])) };
    }, pg);
    for (const [c, w] of Object.entries(r.own)) { owners[c] ||= new Set(); w.forEach(x => owners[c].add(x)); }
    for (const [c, s] of Object.entries(r.rl)) { rules[c] ||= new Set(); s.forEach(x => rules[c].add(x)); }
    await p.close();
  }
  await b.close();
  const bad = [];
  for (const [c, sels] of Object.entries(rules)) {
    if (shared.has(c) || !owners[c]) continue;
    const sec = new Set([...owners[c]].map(x => x.split(':')[1]));
    if (sec.size > 1) bad.push(`  .${c}  usata in: ${[...owners[c]].join(', ')}\n      regole: ${[...sels].slice(0, 4).join(' | ')}`);
  }
  if (bad.length) { console.log('COLLISIONI: classi con regole globali usate in piu\' sezioni (legare le regole all\'id della sezione, o se e\' un componente condiviso voluto aggiungerla a tools/classi-condivise.txt):\n' + bad.join('\n')); process.exit(1); }
  console.log('ok: nessuna collisione di classi (' + Object.keys(rules).length + ' classi con regole controllate)');
})();
