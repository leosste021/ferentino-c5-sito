(function () {
  const U = window.FC5U, D = U.D;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cat = id => D.categorie.find(c => c.id === id);
  const sorted = c => [...c.partite].sort((a, b) => U.kickoff(a) - U.kickoff(b));
  U.header();

  const tabs = (el, onPick, initial = 'prima') => U.tabs(el, D.categorie, onPick, initial);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ANIMAZIONI D'ENTRATA (una volta sola, niente con «riduci movimento») ----------
     reveal(gruppo): gli elementi salgono in dissolvenza uno dopo l'altro quando il primo entra in vista.
     margin positivo in basso = parte un po' PRIMA che la sezione arrivi (anticipa lo scorrimento) */
  const RV = !reduce && 'IntersectionObserver' in window;
  if (RV) document.documentElement.classList.add('rv-on');
  const all = (sel, r = document) => [...r.querySelectorAll(sel)];
  // parte appena UNO qualsiasi degli elementi del gruppo (o di «also», es. il ventaglio delle carte) sta per entrare in vista:
  // anche risalendo dal basso, quando il titolo e' ancora fuori schermo ma i box si vedono gia'
  const reveal = (els, { stagger = 0.08, base = 0, margin = '0px 0px 4% 0px', onIn, onOut, resetOn, also = [] } = {}) => {
    els = [...els].filter(Boolean); if (!els.length) return;
    if (!RV) { if (onIn) onIn(); return; }
    els.forEach((el, i) => { el.setAttribute('data-rv', ''); el.style.setProperty('--rd', (base + i * stagger).toFixed(2) + 's'); });
    let shown = false;
    const show = () => { shown = true; els.forEach(el => el.classList.add('rv-in')); if (onIn) onIn(); };
    const hide = () => { shown = false; els.forEach(el => el.classList.remove('rv-in')); if (onOut) onOut(); };
    const io = new IntersectionObserver(entries => {
      if (!shown) { if (entries.some(e => e.isIntersecting)) show(); return; }
      // risalendo: torna indietro quando il primo elemento (il piu' in alto) e' uscito dal basso, cioe' tutto il gruppo e' sotto
      const e0 = entries.find(e => e.target === els[0]);
      if (!resetOn && e0 && !e0.isIntersecting && e0.boundingClientRect.top > 0) hide();
    }, { rootMargin: margin });
    [...els, ...also.filter(Boolean)].forEach(el => io.observe(el));
    // con resetOn si azzera solo quando si risale fino a quell'elemento (es. le carte: non al club, ma alla classifica)
    if (resetOn) new IntersectionObserver(([e]) => { if (e.isIntersecting && shown && els[0].getBoundingClientRect().top > innerHeight) hide(); }).observe(resetOn);
  };

  /* ---------- HERO: zoom nello stemma (rif. zooproductions.de) ----------
     Un solo SVG con le mura (una immagine, niente ripetizioni) bucate a forma di scudo, il velo amaranto
     sullo scudo con il giglio aperto e il filo d'oro: stesse coordinate, quindi tutto combacia.
     Sopra, un canvas con i contorni dello scudo che si espandono in loop e seguono il mouse.
     Scorrendo: zoom nel giglio (un solo transform), poi FERENTINO C5 appare in bianco con la rotella. */
  (function hero() {
    const hero = $('#hero'), pin = hero.querySelector('.hero-pin'), walls = hero.querySelector('.hero-walls');
    const cv = hero.querySelector('.hero-rings'), cx2 = cv.getContext('2d');
    const title = hero.querySelector('.hero-title'), cue = hero.querySelector('.cue'), vidsBox = hero.querySelector('.hero-vids');
    const ui = hero.querySelector('.hero-ui'); let uiOn = false; // navbar verticale + social + prossima partita: arrivano col titolo
    // --- video a rotazione
    const vids = [...hero.querySelectorAll('.bgv')];
    const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
    const first = (window.FC5C || {}).hero_video || 'partita';
    let list = portrait ? ['allenamento', 'presentazione', 'partita'] /* in verticale parte il piu' leggero */ : ['partita', 'presentazione', 'allenamento'];
    if (!portrait) list = [first, ...list.filter(x => x !== first)];
    vids[0].poster = `assets/video/hero-${list[0]}.webp`; vids[0].classList.add('on');
    if (!reduce && !(navigator.connection && navigator.connection.saveData)) {
      // il video successivo si scarica solo negli ultimi secondi di quello in corso (prima partivano subito tutti e due: ~9 MB
      // in apertura sul telefono); poi dissolvenza incrociata
      let cur = 0, el = 0, nextReady = false;
      const load = (v, i) => { v.preload = 'auto'; v.poster = `assets/video/hero-${list[i]}.webp`; v.src = `assets/video/hero-${list[i]}.mp4`; };
      const prep = () => { if (nextReady || list.length < 2) return; nextReady = true; load(vids[1 - el], (cur + 1) % list.length); };
      load(vids[0], 0);
      vids.forEach((v, k) => {
        v.addEventListener('timeupdate', () => { if (k === el && v.duration && v.currentTime > v.duration - 8) prep(); });
        v.addEventListener('ended', () => {
          if (k !== el) return; prep();
          const nxt = 1 - el; cur = (cur + 1) % list.length;
          vids[nxt].currentTime = 0; vids[nxt].play().catch(() => {});
          vids[nxt].classList.add('on'); vids[el].classList.remove('on');
          el = nxt; nextReady = false;
        });
      });
      new IntersectionObserver(([e]) => { if (e.isIntersecting) vids[el].play().catch(() => {}); else vids[el].pause(); }).observe(hero);
    }
    if (reduce) { hero.classList.add('static'); return; }

    // ogni apertura/ricarica riparte dall'inizio della pagina, cosi' l'entrata si vede sempre (salvo link a una sezione, es. #partite)
    // Eccezione: se il browser ha ricaricato la pagina da solo (sul telefono succede quando finisce la memoria, per esempio
    // rimpicciolendo molto), si torna dov'eri senza entrata. Un ricaricamento voluto passa sempre da «pagehide»; uno forzato no.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    let resumeY = null;
    try {
      const clean = sessionStorage.getItem('fc5-clean'), saved = sessionStorage.getItem('fc5-y');
      sessionStorage.removeItem('fc5-clean');
      // solo se il salvataggio e' recentissimo (ricaricamento forzato dal telefono), non a ogni riapertura del sito
      const at = +sessionStorage.getItem('fc5-yt') || 0;
      if (!clean && saved !== null && +saved > 40 && Date.now() - at < 20000) resumeY = +saved;
      addEventListener('pagehide', () => { try { sessionStorage.setItem('fc5-clean', '1'); } catch (_) {} });
      let sv = 0; addEventListener('scroll', () => { if (sv) return; sv = setTimeout(() => { sv = 0; try { sessionStorage.setItem('fc5-y', String(Math.round(scrollY))); sessionStorage.setItem('fc5-yt', String(Date.now())); } catch (_) {} }, 400); }, { passive: true });
    } catch (_) {}
    // ricaricando con un'ancora nell'indirizzo (es. #club dopo «Torna alla home») si riparte dall'inizio: niente discesa da sola
    const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (location.hash && nav.type === 'reload') history.replaceState(null, '', location.pathname + location.search);
    // salti sempre istantanei (lo scorrimento fluido si accende solo a pagina caricata, vedi html.sm nel CSS)
    const jump = y => scrollTo({ top: y, behavior: 'instant' });
    if (resumeY !== null) { jump(resumeY); addEventListener('load', () => jump(resumeY), { once: true }); }
    else if (!location.hash) { jump(0); addEventListener('load', () => jump(0), { once: true }); }
    else { const go = () => { const t = document.querySelector(location.hash); if (t) jump(t.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)); };
      addEventListener('load', go, { once: true }); }
    // --- forma dal vettoriale ufficiale: solo il giglio
    // Le mura col foro a forma di giglio si RIDISEGNANO in canvas a ogni fotogramma alla scala dello zoom: il bordo del
    // giglio resta vettoriale e nitido anche ingrandito 12 volte (prima si ingrandiva un'immagine gia' disegnata: sgranato).
    // La pietra cresce molto meno del foro (radice della scala), cosi' la foto non si sgrana. Il velo amaranto sta sul
    // video (CSS), quindi c'e' sempre, anche a zoom finito.
    // Sequenza all'apertura (una volta sola per caricamento): compaiono le mura chiuse; i tratti oro della sagoma del giglio
    // arrivano scorrendo ciascuno lungo la propria retta (da fuori schermo) e si incastrano uno dopo l'altro attorno al
    // contorno; a sagoma completa la finestra si apre e dentro compare il video col velo amaranto.
    // Misure del giglio nel PDF: riquadro [143.7, 292.9, 450.5, 660.1]; punto piu' interno (296.7, 457.4), raggio 48.4.
    const C = { x: 297.1, y: 476.5 }, G_H = 367.2, G_W = 306.8, DEEP = { x: 296.7, y: 457.4, r: 48.4 };
    // tempi (secondi): mura in dissolvenza; pezzo centrale che sale dal basso; petali laterali che ruotano verso l'esterno
    const WALL_IN = 0.2, UP = [0.08, 0.45], WINGS = [0.45, 0.45], BAND = WINGS; // la fascia si allarga insieme alla rotazione
    const BAND_Y = [503.4, 550.6]; // la fascia (il «nodo») del gambo: si allarga dal centro e lega i tre pezzi
    const STEM_X = [268.2, 326.1]; // senza la fascia il gambo prosegue dritto: due rette che legano la parte alta e la bassa
    const FREEZE_T = (() => { const v = new URLSearchParams(location.search).get('intro'); return v === null ? null : +v; })();
    const PIV = [297.1, 515], ROT0 = 50 * Math.PI / 180; // perno comune al centro del giglio; partenza: diagonali in verticale
    // i pezzi sono pieni d'oro (niente trasparenza); a giglio completo l'oro sfuma e si apre la finestra sul video
    const BUILD_END = BAND[0] + BAND[1], OPEN = [BUILD_END + 0.03, 0.45];
    const ENT = OPEN[0] + OPEN[1]; // a finestra aperta partono contorni e «Scorri»
    const wallcv = hero.querySelector('.hero-wallcv'), wctx = wallcv.getContext('2d');
    let giglioPath = null, trio = null, pieces = [], edges = [], perim = 1, geo = null, t0 = 0, introDone = false, closedA = 1, built = false, raf = 0;
    // tracciato del giglio -> tratti (rette e piccole curve degli angoli) nelle coordinate proprie del tracciato
    const parsePieces = d => {
      const tk = d.match(/[MLHVCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi), out = []; let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
      const num = () => +tk[i++];
      while (i < tk.length) {
        if (/[A-Za-z]/.test(tk[i])) cmd = tk[i++];
        if (cmd === 'M') { x = sx = num(); y = sy = num(); cmd = 'L'; continue; }
        if (cmd === 'Z' || cmd === 'z') { if (Math.hypot(x - sx, y - sy) > 0.01) out.push({ t: 'L', a: [x, y], b: [sx, sy] }); x = sx; y = sy; continue; }
        if (cmd === 'L') { const a = [x, y]; x = num(); y = num(); out.push({ t: 'L', a, b: [x, y] }); }
        else if (cmd === 'H') { const a = [x, y]; x = num(); out.push({ t: 'L', a, b: [x, y] }); }
        else if (cmd === 'V') { const a = [x, y]; y = num(); out.push({ t: 'L', a, b: [x, y] }); }
        else if (cmd === 'C') { const a = [x, y], c1 = [num(), num()], c2 = [num(), num()]; x = num(); y = num(); out.push({ t: 'C', a, c1, c2, b: [x, y] }); }
        else i++;
      }
      return out.filter(p => Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) > 0.01);
    };
    // sfondo: colore piatto, il nero del DS (--fc-neutral-900); nessuna immagine da scaricare
    const WALL_FLAT = '#0B0405', img = { naturalWidth: 0 };
    const mtx = t => { const mm = /matrix\(([^)]+)\)/.exec(t || ''); return mm ? mm[1].split(/[ ,]+/).map(Number) : [1, 0, 0, 1, 0, 0]; };
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease-in-out
    const smooth = (t, a, d) => { const x = Math.min(1, Math.max(0, (t - a) / d)); return x * x * (3 - 2 * x); };
    wallcv.style.opacity = 0;
    fetch('assets/logo/stemma-ufficiale.svg').then(r => r.text()).then(txt => {
      const doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
      const P = n => ({ p: new Path2D(n.getAttribute('d')), m: mtx(n.getAttribute('transform')) });
      const gn = doc.querySelector('path[data-role="giglio"]');
      giglioPath = P(gn); pieces = parsePieces(gn.getAttribute('d'));
      // tre pezzi (assets/logo/giglio-pezzi.json, nel sistema del PDF). Tagli in alto: dal fondo della fessura fra i petali
      // al punto in cui i petali laterali si staccano dal gambo; in basso: dai lati della fascia alla rientranza fra le punte.
      // Centrale = petalo alto + gambo + fascia + punta in basso. Diagonali: petalo sinistro + punta in basso a destra,
      // petalo destro + punta in basso a sinistra (cosi' la rotazione attorno al centro e' bilanciata)
      fetch('assets/logo/giglio-pezzi.json?v=4').then(r => r.json()).then(j => {
        const poly = (...lists) => { const q = new Path2D(); for (const pts of lists) { pts.forEach((v, k) => k ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); } return q; };
        trio = { left: poly(j.left, j.lobeR), center: poly(j.center), right: poly(j.right, j.lobeL) };
      }).catch(() => {});
      let acc = 0; for (const q of pieces) { q.len = q.t === 'L' ? Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) : Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) * 1.1; q.c0 = acc; acc += q.len; }
      perim = acc;
      // lati del pittogramma: i pezzetti dritti consecutivi e allineati (scarti del PDF) diventano un solo lato
      edges = [];
      for (const q of pieces) {
        if (q.t !== 'L') continue;
        const e = edges[edges.length - 1];
        if (e && Math.hypot(e.b[0] - q.a[0], e.b[1] - q.a[1]) < 0.05) {
          const a1 = Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]), a2 = Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]);
          let da = Math.abs(a1 - a2); if (da > Math.PI) da = 2 * Math.PI - da;
          if (da < 0.07) { e.b = q.b; continue; }
        }
        edges.push({ a: q.a.slice(), b: q.b.slice() });
      }
      edges = edges.filter(e => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > 6); // i lati minuscoli compaiono in dissolvenza a fine costruzione
      build(); measureScroll(); hero.classList.add('ready'); requestAnimationFrame(rings);
      // se la pagina si riapre gia' scorsa (ricarica a meta' sito) niente entrata
      const start = () => { if (t0) return; t0 = performance.now(); if (scrollY > top0 + 20) { t0 = -1e7; } schedule(); };
      start(); // fondo piatto: l'entrata parte subito
    });

    function build() {
      const vw = pin.clientWidth, vh = pin.clientHeight;
      const gh = Math.max(200, Math.min(vh * 0.6, vw * 0.8 * G_H / G_W));
      const cyp = vh * 0.5, cxp = vw / 2, su = gh / G_H;
      // densita' del canvas con un tetto sul totale dei pixel: si ridisegna a ogni fotogramma, deve restare leggero
      const dw = Math.max(0.75, Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3.2e6 / (vw * vh))));
      const fx = cxp + (DEEP.x - C.x) * su, fy = cyp + (DEEP.y - C.y) * su; // lo zoom entra nel punto piu' pieno del giglio
      const far = Math.hypot(Math.max(fx, vw - fx), Math.max(fy, vh - fy));
      geo = { vw, vh, cxp, cyp, su, dw, dpr: 1, fx, fy, sMax: far / (DEEP.r * su) * 1.1 };
      wallcv.width = Math.round(vw * dw); wallcv.height = Math.round(vh * dw);
      cv.width = vw; cv.height = vh; // contorni a densita' 1: linee sottili, costo basso
      schedule();
    }

    // disegna le mura con lo zoom S (foro) e la scala TS (pietra), entrambe attorno al punto (fx, fy)
    function drawWalls(S, TS, tb) {
      const { dw, su, cxp, cyp, fx, fy } = geo, ctx = wctx, W = wallcv.width, H = wallcv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = WALL_FLAT; ctx.fillRect(0, 0, W, H);
      if (img.naturalWidth) { // una sola immagine a coprire (niente ripetizioni)
        const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight) * TS;
        const w = img.naturalWidth * sc, h = img.naturalHeight * sc;
        const ox = fx * dw - (fx * dw - (W - img.naturalWidth * sc / TS) / 2) * TS, oy = fy * dw - (fy * dw - (H - img.naturalHeight * sc / TS) / 2) * TS;
        ctx.drawImage(img, ox, oy, w, h);
      }
      // giglio: coordinate del PDF -> schermo, con lo zoom S attorno a (fx, fy)
      const k = dw * S * su, ex = dw * (fx + S * (cxp - fx) - S * C.x * su), ey = dw * (fy + S * (cyp - fy) - S * C.y * su);
      const at = m => { ctx.setTransform(k, 0, 0, k, ex, ey); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); };
      at(giglioPath.m);
      // finestra: durante la costruzione il foro lo fanno i tre pezzi (sotto); a costruzione finita e' il giglio intero
      if (built) { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fill(giglioPath.p); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.lineWidth = 3 * Math.sqrt(S) / (S * su); ctx.strokeStyle = '#C8AD64'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (built) {
        if (closedA > 0.002) {
          // la finestra si apre dal centro verso i bordi: l'oro resta pieno fuori da un cerchio che cresce (niente oro
          // semitrasparente sopra il video scuro, che dava una mezza tinta marrone e «sporcava» la forma)
          const o = 1 - closedA, r = 260 * (o < 0.5 ? 2 * o * o : 1 - Math.pow(-2 * o + 2, 2) / 2);
          ctx.save(); ctx.setTransform(k, 0, 0, k, ex, ey);
          const cl = new Path2D(); cl.rect(-1e4, -1e4, 2e4, 2e4); cl.arc(DEEP.x, DEEP.y + 10, Math.max(0.01, r), 0, Math.PI * 2); ctx.clip(cl, 'evenodd');
          at(giglioPath.m); ctx.fillStyle = '#C8AD64'; ctx.fill(giglioPath.p); ctx.restore(); at(giglioPath.m);
        }
        ctx.stroke(giglioPath.p); return;
      }
      ctx.globalCompositeOperation = 'source-over';
      // costruzione in pezzi pieni d'oro: il pezzo centrale (senza la fascia) sale dal basso e si posa; le due diagonali,
      // partite in verticale dietro il centrale, ruotano attorno al centro del giglio (petalo sinistro a sinistra e la sua
      // punta bassa a destra, e viceversa); infine la fascia si allarga dal centro e lega i tre pezzi
      if (!trio) return;
      const eo = t => 1 - Math.pow(1 - t, 3); // niente rimbalzo: si posano morbidi
      const up = Math.min(1, Math.max(0, (tb - UP[0]) / UP[1])), wg = Math.min(1, Math.max(0, (tb - WINGS[0]) / WINGS[1]));
      const bd = Math.min(1, Math.max(0, (tb - BAND[0]) / BAND[1]));
      const farY = (geo.vh / (S * su)) + G_H; // da sotto il bordo dello schermo
      ctx.fillStyle = '#C8AD64';
      if (wg > 0) for (const [path, sg] of [[trio.left, 1], [trio.right, -1]]) {
        const e = eo(wg), sc = 0.6 + 0.4 * e;
        ctx.save(); ctx.setTransform(k, 0, 0, k, ex, ey);
        ctx.translate(PIV[0], PIV[1]); ctx.rotate(sg * ROT0 * (1 - e)); ctx.scale(sc, sc); ctx.translate(-PIV[0], -PIV[1]);
        ctx.globalAlpha = Math.min(1, wg * 5); ctx.fill(path); ctx.restore();
      }
      if (up > 0) { // il centrale sopra le diagonali (escono da dietro); la fascia a parte, il gambo dritto al suo posto
        ctx.save(); ctx.setTransform(k, 0, 0, k, ex, ey); ctx.translate(0, farY * (1 - eo(up)));
        const cl = new Path2D(); cl.rect(-1e4, -1e4, 2e4, 2e4); cl.rect(0, BAND_Y[0], 600, BAND_Y[1] - BAND_Y[0]); ctx.clip(cl, 'evenodd');
        ctx.globalAlpha = 1; ctx.fill(trio.center); ctx.restore();
        // al posto della fascia il gambo continua dritto (niente buco): lega la parte alta e la bassa
        ctx.save(); ctx.setTransform(k, 0, 0, k, ex, ey); ctx.translate(0, farY * (1 - eo(up)));
        ctx.fillRect(STEM_X[0], BAND_Y[0] - 0.5, STEM_X[1] - STEM_X[0], BAND_Y[1] - BAND_Y[0] + 1); ctx.restore();
      }
      if (bd > 0) { // la fascia si allarga dal centro e lega i pezzi
        ctx.save(); ctx.setTransform(k, 0, 0, k, ex, ey);
        ctx.beginPath(); ctx.rect(0, BAND_Y[0] - 0.4, 600, BAND_Y[1] - BAND_Y[0] + 0.8); ctx.clip();
        const s0 = (STEM_X[1] - STEM_X[0]) / 72.6; // parte dalla larghezza del gambo: le sporgenze escono dalle rette
        ctx.translate(C.x, 0); ctx.scale(s0 + (1 - s0) * eo(bd), 1); ctx.translate(-C.x, 0);
        ctx.fill(trio.center); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // --- contorni del giglio che si espandono in loop, lenti, e seguono il mouse (effetto tunnel verso il cursore)
    let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, rp = 0, ringA = 0;
    addEventListener('pointermove', e => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; }, { passive: true });
    const N = 5, KMAX = 4, SPEED = 1 / 25; // ogni contorno impiega 25 s ad allargarsi; ne nasce uno ogni 5 s
    function rings(ts) {
      requestAnimationFrame(rings);
      if (!geo || rp > 0.2 || document.hidden || ringA <= 0) { if (ringA <= 0 && geo) cx2.clearRect(0, 0, cv.width, cv.height); return; }
      const t = ts / 1000, { vw, vh, cxp, cyp, su, dpr } = geo, m = giglioPath.m;
      mx += (tmx - mx) * 0.12; my += (tmy - my) * 0.12;
      const ox = (mx * vw - cxp), oy = (my * vh - cyp);
      cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.clearRect(0, 0, cv.width, cv.height);
      // niente linee dentro la finestra: si ritaglia fuori dal giglio
      cx2.save();
      const base = new Path2D();
      base.addPath(giglioPath.p, new DOMMatrix([su * dpr * m[0], m[1] * su * dpr, m[2] * su * dpr, m[3] * su * dpr, (cxp + (m[4] - C.x) * su) * dpr, (cyp + (m[5] - C.y) * su) * dpr]));
      const clip = new Path2D(); clip.rect(0, 0, cv.width, cv.height); clip.addPath(base); cx2.clip(clip, 'evenodd');
      for (let i = 0; i < N; i++) {
        const ph = (t * SPEED + i / N) % 1, k = Math.exp(ph * Math.log(KMAX));
        const a = Math.min(1, ph / 0.1) * Math.pow(1 - ph, 1.1) * 0.95 * ringA;
        const f = 0.6 * (1 - 1 / k); // i contorni grandi si spostano di piu': tunnel verso il cursore
        const s2 = su * k * dpr, ex = (cxp + ox * f) * dpr, ey = (cyp + oy * f) * dpr;
        cx2.setTransform(s2 * m[0], s2 * m[1], s2 * m[2], s2 * m[3], ex + (m[4] - C.x) * s2, ey + (m[5] - C.y) * s2);
        cx2.lineWidth = 2 * dpr / s2; cx2.strokeStyle = `rgba(200,173,100,${(a * 0.35).toFixed(3)})`; // oro del logo, tenue
        cx2.stroke(giglioPath.p);
      }
      cx2.restore();
    }

    // --- scorrimento: 0-0.6 zoom nel giglio, 0.4-0.8 appare il titolo, poi l'hero si sblocca subito
    let span = 0, top0 = 0, lastKey = '';
    function measureScroll() { span = hero.offsetHeight - pin.clientHeight; top0 = hero.getBoundingClientRect().top + scrollY; }
    function schedule() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick() {
      raf = 0; if (!geo || !giglioPath) return;
      const p = span > 0 ? Math.min(1, Math.max(0, (scrollY - top0) / span)) : 0; rp = p; // risalendo si torna alle mura
      const z = Math.min(1, p / 0.6), e = Math.pow(z, 2.1); // zoom nel primo 60% della corsa
      // entrata (secondi dall'apertura): da grande a piccolo, in dissolvenza dal fondo
      const t = FREEZE_T !== null ? FREEZE_T : t0 ? (performance.now() - t0) / 1000 : 0; // ?intro=1.2 blocca l'entrata a quell'istante (solo per le prove)
      const entS = 1;
      // il giglio pieno sfuma col tempo (e subito se si scorre); una volta schiarito resta schiarito
      const scrollFade = Math.max(0, 1 - z / 0.12);
      // la finestra si apre a sagoma completa (o subito se si scorre); una volta aperta resta aperta
      closedA = Math.min(closedA, 1 - smooth(t, OPEN[0], OPEN[1]), scrollFade);
      if (!built && (t > BUILD_END + 0.02 || z > 0.01 || !t0 || t0 < 0)) built = t0 !== 0 || z > 0.01;
      ringA = smooth(t, ENT, 0.8);
      const S = (1 + e * (geo.sMax - 1)) * entS, TS = Math.pow(1 + e * (geo.sMax - 1), 0.4) * entS;
      wallcv.style.opacity = t0 ? Math.min(1, t / WALL_IN).toFixed(3) : 0;
      vidsBox.style.opacity = t0 ? smooth(t, BUILD_END - 0.35, 0.3).toFixed(3) : 0; // il video si accende gia' nascosto sotto l'oro: la finestra lo trova pronto
      walls.style.opacity = z < 0.7 ? 1 : Math.max(0, 1 - (z - 0.7) / 0.28);
      const key = [S.toFixed(4), TS.toFixed(4), closedA.toFixed(3), built ? 'b' : t.toFixed(3), trio ? 1 : 0].join();
      // fuori dall'apertura i canvas si riducono a 1 pixel (memoria liberata, importante sui telefoni); tornando si ridisegnano
      if (z >= 0.99) { if (wallcv.width > 1) { wallcv.width = wallcv.height = 1; lastKey = ''; } }
      else { if (wallcv.width === 1) { wallcv.width = Math.round(geo.vw * geo.dw); wallcv.height = Math.round(geo.vh * geo.dw); } if (key !== lastKey) { drawWalls(S, TS, t); lastKey = key; } }
      if (p > 0.25) { if (cv.width > 1) { cv.width = cv.height = 1; } } else if (cv.width === 1) { cv.width = geo.vw; cv.height = geo.vh; }
      cv.style.opacity = Math.max(0, 1 - p / 0.12);

      const tp = Math.min(1, Math.max(0, (p - 0.4) / 0.4)); // titolo: da trasparente a pieno mentre si entra nel giglio; poco dopo l'hero si sblocca (niente tratto morto)
      title.style.opacity = tp;
      if (ui) { ui.style.opacity = tp; const on = tp > 0.6; if (on !== uiOn) { uiOn = on; ui.classList.toggle('on', on); document.body.classList.toggle('hv-on', on); } }
      title.style.transform = `translateY(${(1 - tp) * 30}px) scale(${0.96 + tp * 0.04})`;
      cue.style.opacity = Math.max(1 - p / 0.08, tp) * smooth(t, ENT + 0.3, 0.4); // «Scorri» sulle mura e di nuovo sotto il titolo
      vidsBox.style.setProperty('--veil', (tp * 0.35).toFixed(3)); // il video si scurisce un po' sotto il titolo
      if (!introDone) { if (t0 && closedA <= 0.002 && built && t > ENT + 1) introDone = true; else schedule(); } // l'animazione d'apertura gira da sola, poi si ridisegna solo scorrendo
    }
    addEventListener('scroll', schedule, { passive: true });
    // clic sul giglio (a entrata finita): si scorre da soli fino alla scritta piena, con lo stesso zoom della rotella
    const inGiglio = (cx, cy) => {
      if (!geo || !giglioPath || !built || rp > 0.02) return false;
      const { dw, su, cxp, cyp } = geo, m = giglioPath.m, r = wallcv.getBoundingClientRect();
      wctx.save(); wctx.setTransform(dw * su, 0, 0, dw * su, dw * (cxp - C.x * su), dw * (cyp - C.y * su)); wctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      const hit = wctx.isPointInPath(giglioPath.p, (cx - r.left) * dw, (cy - r.top) * dw); wctx.restore(); return hit;
    };
    let autoScroll = 0;
    const glideTo = (y, ms) => {
      cancelAnimationFrame(autoScroll); const y0 = scrollY, t1 = performance.now(), de = document.documentElement, sb = de.style.scrollBehavior;
      de.style.scrollBehavior = 'auto';
      const stop = () => { cancelAnimationFrame(autoScroll); de.style.scrollBehavior = sb; removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
      addEventListener('wheel', stop, { passive: true, once: true }); addEventListener('touchstart', stop, { passive: true, once: true }); // l'utente riprende il controllo
      (function f(t) { const k = Math.min(1, (t - t1) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, y0 + (y - y0) * e); if (k < 1) autoScroll = requestAnimationFrame(f); else stop(); })(t1);
    };
    // clic sul giglio: si scende fin dove compare gia' l'header
    pin.addEventListener('click', e => { if (inGiglio(e.clientX, e.clientY)) { e.preventDefault(); glideTo(top0 + span * 0.985, 1700); } });
    pin.addEventListener('pointermove', e => { pin.style.cursor = inGiglio(e.clientX, e.clientY) ? 'pointer' : ''; }, { passive: true });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (giglioPath) { build(); measureScroll(); lastKey = ''; schedule(); } }, 120); });
  })();

  /* ---------- PROSSIME PARTITE ---------- */
  const rail = $('#pp-rail');
  let cdTarget = null, cdCat = 'prima'; let ppShown = false, ppIn = false;
  function relDay(m) {
    const t = new Date(), k = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const [y, mo, d] = m.data.split('-').map(Number); const diff = Math.round((new Date(y, mo - 1, d) - k) / 864e5);
    return diff === 0 ? 'Oggi' : diff === 1 ? 'Domani' : '';
  }
  function renderMatches(id) {
    cdCat = id;
    const c = cat(id), list = sorted(c);
    const nextIdx = list.findIndex(m => !U.isPast(m));
    const past = nextIdx < 0 ? list : list.slice(0, nextIdx); // tutte le giocate: si scorrono a sinistra
    const fut = nextIdx < 0 ? [] : list.slice(nextIdx);
    const col = (m, kind) => {
      const p = U.dParts(m);
      const meta = `<div class="meta"><b>${p.d} ${U.MESI[p.mo - 1]} ${p.y}</b>${m.ora ? m.ora : 'Orario da definire'}<br>${esc(m.campo || 'Campo da definire')}</div>`;
      const rel = relDay(m); // «Oggi» / «Domani» al posto della data, come Inter
      const big = kind === 'past' && m.risultato ? `<div class="big score">${esc(m.risultato.replace('-', ' - '))}</div>` : `<div class="big">${rel || `${U.pad(p.d)} ${U.MESI[p.mo - 1]}`}</div>`;
      const team = n => `<div class="${n === U.FER ? 'fer' : ''}">${esc(n)}</div>`;
      const tag = kind === 'past' ? `<span class="tag">${m.risultato ? 'Finale' : 'Risultato in arrivo'}</span>` : kind === 'next' ? '<span class="tag">Prossima<span class="cdm" id="cdm"></span></span>' : '';
      const acts = kind === 'past' ? '' :
        `<button type="button" class="btn ${kind === 'next' ? 'btn-gold' : 'btn-line'}" data-ics="${esc(m.data)}" ${m.ora ? '' : 'disabled title="Orario non ancora comunicato"'}>${U.ICON.cal} ${m.ora ? 'Aggiungi al calendario' : 'Orario in arrivo'}</button>
         <a class="btn btn-line" href="${U.mapsUrl(m)}" target="_blank" rel="noopener">${U.ICON.pin} Indicazioni<span class="vh"> (si apre in una nuova scheda)</span></a>`;
      return `<article class="mcol ${kind}" aria-label="${esc(U.short(m.casa))} contro ${esc(U.short(m.ospite))}, ${p.d} ${U.MESI_L[p.mo - 1]}">${tag}<div class="comp"><img src="assets/logo/lnd-calcio-a5-bianco.svg" alt="LND Calcio a 5"></div>${meta}${big}<div class="teams">${team(m.casa)}${team(m.ospite)}</div><div class="acts">${acts}</div></article>`;
    };
    let html = past.map(m => col(m, 'past')).join('');
    html += fut.map((m, i) => col(m, i === 0 ? 'next' : 'fut')).join('');
    if (!list.length) html += `<article class="mcol empty"><p>Il calendario ${esc(c.label)} sarà pubblicato a breve.</p></article>`;
    html += `<a class="mcol allcal" href="calendario.html?cat=${id}"><h3>Tutte<br>le partite</h3><span>Vedi il calendario &gt;</span></a>`;
    rail.innerHTML = html;
    if (RV && !ppIn) rail.classList.add('pp-pre'); // nascosti fino all'entrata della sezione
    fitTeams();
    rail.onclick = e => { const b = e.target.closest('[data-ics]'); if (!b || b.disabled) return; const m = list.find(x => x.data === b.dataset.ics); U.ics([m], `ferentino-c5-${m.data}.ics`); };
    // la prossima partita e la prima colonna visibile, quelle giocate restano a sinistra
    requestAnimationFrame(() => { const n = rail.querySelector('.mcol.next'); rail.scrollLeft = n ? n.offsetLeft - rail.offsetLeft : 0; navState();
      if (ppShown || !RV) return; ppShown = true;
      // entrata: i box partono dalla prossima partita e si aprono verso i lati (come le carte).
      // Fino all'entrata restano nascosti fin dal primo disegno (classe pp-pre messa insieme al contenuto): niente box che
      // compaiono aperti e poi si richiudono. L'apertura usa animazioni della GPU (Web Animations), solo sui box in vista.
      const play = () => {
        const boxes = [...rail.querySelectorAll('.mcol')], ni = Math.max(0, boxes.findIndex(b => b.classList.contains('next')));
        const vw = rail.clientWidth, sl = rail.scrollLeft, x0 = boxes[ni].offsetLeft;
        ppIn = true; rail.classList.remove('pp-pre');
        boxes.forEach((b, i) => {
          b.getAnimations().forEach(a => a.cancel());
          if (i === ni || b.offsetLeft + b.offsetWidth < sl - 40 || b.offsetLeft > sl + vw + 40) return;
          const dx = Math.max(-vw * 0.5, Math.min(vw * 0.5, x0 - b.offsetLeft)), dl = Math.min(400, Math.abs(i - ni) * 70);
          b.animate([{ transform: `translateX(${dx.toFixed(0)}px) scale(.94)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
            { duration: 1100, delay: dl, easing: 'cubic-bezier(.25,.7,.3,1)', fill: 'backwards' });
        });
      };
      const hide = () => { ppIn = false; rail.querySelectorAll('.mcol').forEach(b => b.getAnimations().forEach(a => a.cancel())); rail.classList.add('pp-pre'); };
      reveal([$('#partite .pp-head'), $('#partite .pp-sub')], { margin: '0px 0px 10% 0px', also: [rail], onIn: play, onOut: hide });
    });
    cdTarget = fut.find(m => m.ora) || null;
    // niente file .ics vuoti: il pulsante si spegne se non ci sono partite future con orario
    const syncList = list.filter(m => !U.isPast(m) && m.ora), sync = $('#cd-sync');
    sync.disabled = !syncList.length;
    sync.title = syncList.length ? '' : 'Nessuna partita in programma con orario';
    sync.onclick = () => U.ics(syncList, `ferentino-c5-${id}-calendario.ics`);
    const sync2 = $('#pp-sync'); sync2.disabled = sync.disabled; sync2.onclick = sync.onclick;
    tickCd();
  }
  // nomi delle squadre nei box: una riga sola e stessa misura per tutti (si riduce quanto serve al nome piu' lungo)
  function fitTeams() {
    rail.style.removeProperty('--tf');
    const ds = [...rail.querySelectorAll('.mcol .teams div')]; if (!ds.length) return;
    // larghezza VERA del testo (Range), non quella del contenitore: rileva il troppo lungo anche dove il browser lo nasconderebbe
    const tw = d => { const g = document.createRange(); g.selectNodeContents(d); return g.getBoundingClientRect().width; };
    const fs = parseFloat(getComputedStyle(ds[0]).fontSize), r = Math.max(...ds.map(d => tw(d) / Math.max(1, d.clientWidth - 1)));
    if (r > 1.001) rail.style.setProperty('--tf', Math.max(10, fs / r * 0.97).toFixed(1) + 'px');
  }
  { let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fitTeams, 120); }); addEventListener('load', fitTeams);
    if (document.fonts) { document.fonts.ready.then(fitTeams); document.fonts.addEventListener('loadingdone', fitTeams); } } // i font arrivano dopo: si rimisura
  function tickCd() {
    const box = $('#cd-num');
    if (!cdTarget) {
      box.innerHTML = ['Giorni', 'Ore', 'Min', 'Sec'].map(l => `<div aria-hidden="true"><b>--</b><small>${l}</small></div>`).join('<i aria-hidden="true">:</i>');
      box.setAttribute('aria-label', 'Data della prossima partita non ancora comunicata'); return;
    }
    let s = Math.max(0, Math.floor((U.kickoff(cdTarget) - Date.now()) / 1000));
    const v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
    box.innerHTML = v.map((n, i) => `<div aria-hidden="true"><b>${U.pad(n)}</b><small>${['Giorni', 'Ore', 'Min', 'Sec'][i]}</small></div>`).join('<i aria-hidden="true">:</i>');
    box.setAttribute('aria-label', s ? `Mancano ${v[0]} giorni, ${v[1]} ore e ${v[2]} minuti` : 'La partita e in corso');
    // versione corta dentro la carta «Prossima» (mobile)
    const mini = $('#cdm'); if (mini) mini.textContent = s ? `tra ${v[0] ? v[0] + 'g ' : ''}${U.pad(v[1])}h ${U.pad(v[2])}m` : 'si gioca ora'; // il « · » lo mette il CSS (a capo su telefono non serve)
  }
  // frecce della fila partite (stile gia previsto nel CSS): per chi non trascina e per la tastiera
  const nav = $('#pp-nav');
  nav.innerHTML = `<button type="button" data-d="-1" aria-label="Partite precedenti">${U.ICON.left}</button><button type="button" data-d="1" aria-label="Partite successive">${U.ICON.right}</button>`;
  nav.onclick = e => { const b = e.target.closest('button'); if (!b) return; const w = rail.querySelector('.mcol')?.offsetWidth || 344; rail.scrollBy({ left: b.dataset.d * w * Math.max(1, Math.floor(rail.clientWidth / w) - 1 || 1), behavior: reduce ? 'auto' : 'smooth' }); };
  function navState() {
    const max = rail.scrollWidth - rail.clientWidth - 2;
    nav.hidden = max <= 0;
    nav.children[0].disabled = rail.scrollLeft <= 2; nav.children[1].disabled = rail.scrollLeft >= max;
  }
  rail.addEventListener('scroll', navState, { passive: true }); addEventListener('resize', navState);
  rail.addEventListener('keydown', e => { if (e.target !== rail) return; const w = rail.querySelector('.mcol')?.offsetWidth || 344; if (e.key === 'ArrowRight') { rail.scrollBy({ left: w, behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); } if (e.key === 'ArrowLeft') { rail.scrollBy({ left: -w, behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); } });
  setInterval(tickCd, 1000);
  // trascinamento col mouse sulla fila delle partite: segue il mouse, al rilascio prosegue per inerzia e si posa morbido sul
  // box piu' vicino. Niente aggancio del browser (scroll-snap) col mouse: era lui a far scattare la fila in un altro punto
  (function drag() {
    let down = false, sx = 0, sl = 0, moved = false, lx = 0, lt = 0, v = 0, raf = 0;
    const offs = () => [...rail.querySelectorAll('.mcol')].map(b => b.offsetLeft - rail.firstElementChild.offsetLeft);
    const glide = vel => {
      cancelAnimationFrame(raf);
      const x0 = rail.scrollLeft, max = rail.scrollWidth - rail.clientWidth, guess = x0 + vel * 0.35;
      const o = offs(); let to = o.reduce((b, x) => Math.abs(x - guess) < Math.abs(b - guess) ? x : b, o[0] || 0); to = Math.max(0, Math.min(max, to));
      const ms = Math.min(900, Math.max(380, Math.abs(to - x0) * 0.9)), t0 = performance.now();
      (function f(t) { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); rail.scrollLeft = x0 + (to - x0) * e; if (k < 1 && !down) raf = requestAnimationFrame(f); })(t0);
    };
    rail.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('a,button')) return; e.preventDefault(); cancelAnimationFrame(raf); down = true; moved = false; sx = lx = e.clientX; lt = performance.now(); v = 0; sl = rail.scrollLeft; rail.classList.add('drag'); });
    rail.addEventListener('dragstart', e => e.preventDefault());
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 3) moved = true; const t = performance.now(); v = v * 0.7 + ((e.clientX - lx) / Math.max(1, t - lt)) * 0.3; lx = e.clientX; lt = t; rail.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; rail.classList.remove('drag'); if (performance.now() - lt > 120) v = 0; if (moved) glide(-v * 1000); });
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  })();
  tabs($('#pp-tabs'), renderMatches);

  /* ---------- CLASSIFICA ---------- */
  function renderTable(id) {
    const c = cat(id), box = $('#cls');
    box.className = 'cls' + (id === 'u21' ? ' u21' : '');

    if (!c.classifica.length) { box.innerHTML = `<div class="none">La classifica ${esc(c.label)} sarà pubblicata a breve.</div>`; return; }
    box.innerHTML = `<table><thead><tr><th>#</th><th>Squadra</th><th>Pt</th><th>G</th><th class="ext">V</th><th class="ext">N</th><th class="ext">P</th><th class="ext">GF</th><th class="ext">GS</th><th class="ext">DR</th></tr></thead><tbody>` +
      c.classifica.map(r => `<tr class="${r.ferentino ? 'fer' : ''}"><td class="pos">${r.pos}</td><td class="team"><div>${r.stemma ? `<img src="${r.stemma}" alt="" loading="lazy">` : ''}${esc(r.squadra)}</div></td><td class="pt">${r.pt}</td><td>${r.g}</td>` +
        ['v', 'n', 'p', 'gf', 'gs'].map(k => `<td class="ext">${r[k] ?? ''}</td>`).join('') + `<td class="ext">${r.gf != null ? (r.gf - r.gs > 0 ? '+' : '') + (r.gf - r.gs) : ''}</td></tr>`).join('') +
      `</tbody></table><div class="src">${esc(c.campionato)} · aggiornata al ${esc(c.aggiornata)}</div>`;
    if (!clsShown) { clsShown = true; reveal(box.querySelectorAll('tr'), { stagger: 0.045, base: 0.15, margin: '0px 0px 18% 0px' }); }
  }
  let clsShown = false;
  reveal([$('#classifica .h2'), $('#cls-tabs')], { margin: '0px 0px 18% 0px' });
  (function () { const art = $('.cls-art'); if (!art) return; if (!RV) { art.classList.add('in'); return; }
    new IntersectionObserver(([e]) => { if (e.isIntersecting) art.classList.add('in'); else if (e.boundingClientRect.top > 0) art.classList.remove('in'); }, { threshold: 0.2 }).observe(art); })();
  tabs($('#cls-tabs'), renderTable);

  /* ---------- SQUADRA: carte stile «draft» ----------
     Posizione CONTINUA (pos, in carte): trascinamento, frecce, hover sui lati e scorrimento automatico muovono solo il
     «bersaglio»; un unico ciclo porta pos verso il bersaglio con una velocita' massima -> niente scatti ne' velocita' assurde.
     Ogni carta e' disposta in base alla sua distanza (anche frazionaria) dalla centrale. */
  let spread = RV ? 0 : 1; // ventaglio delle carte (vedi entrata della sezione giocatori)
  const digits = n => String(n).split('').map(d => `<img src="assets/numeri/${d}.png" alt="">`).join('');
  const shirt = p => p.ruolo === 'Portiere' ? 'assets/maglie/portiere.webp' : 'assets/maglie/home.webp';
  const deck = $('#deck'), deckIn = $('#deck-in'), sq = $('#squadra'), count = $('#deck-count');
  let rosa = [], cards = [], pos = 0, target = 0, shown = -1, pauseUntil = 0, hoverDeck = false, deckVisible = false, timer = null, raf = 0;
  const card = (p, i) => {
    const gk = p.ruolo === 'Portiere', val = v => v == null ? '—' : v;
    return `<article class="card${gk ? ' gk' : ''}" data-i="${i}" aria-label="Numero ${p.numero}, ${esc(p.nome)} ${esc(p.cognome)}, ${esc(p.ruolo)}">
      <div class="card-top"><span class="card-num">${digits(p.numero)}</span><span class="card-role">${esc(p.ruolo)}</span></div>
      <img class="card-crest" src="assets/logo/stemma.png" alt="" width="36" height="52">
      <div class="card-shirt"><img src="${shirt(p)}" alt="" loading="lazy"><span class="chest">${digits(p.numero)}</span></div>
      <div class="card-name"><small>${esc(p.nome)}</small><b>${esc(p.cognome)}</b></div>
      <div class="card-stats"><div><b>${val(p.partite)}</b><small>Partite</small></div><div><b>${val(gk ? p.parate : p.gol)}</b><small>${gk ? 'Parate' : 'Gol'}</small></div></div>
    </article>`;
  };
  // fotogrammi chiave per distanza 0, 1, 2, 3 dalla centrale (desktop / telefono)
  const KF = {
    x: [0, 88, 158, 215], rot: [0, 36, 48, 56], sc: [1, .86, .72, .6], op: [1, .75, .5, 0], br: [1, .6, .42, .3], bl: [0, 0, 3, 6],
  };
  const KFm = { ...KF, x: [0, 80, 150, 210], op: [1, .75, 0, 0], bl: [0, 0, 0, 0] }; // telefono: niente sfocatura (pesa sulla memoria)
  const lerpK = (arr, a) => { const i = Math.min(2, Math.floor(a)), f = Math.min(1, a - i); return arr[i] + (arr[i + 1] - arr[i]) * f; };
  const mobile = () => innerWidth <= 640;
  function layout() {
    const n = rosa.length, K = mobile() ? KFm : KF;
    cards.forEach((el, i) => {
      let d = ((i - pos) % n + n) % n; if (d > n / 2) d -= n;
      const a = Math.abs(d);
      if (a >= 3) { el.style.opacity = 0; el.style.visibility = 'hidden'; el.style.pointerEvents = 'none'; return; }
      const sg = Math.sign(d);
      el.style.visibility = 'visible';
      const sp = spread; // entrata: 0 = tutte al centro, 1 = ventaglio aperto
      // mentre si aprono le laterali restano DIETRO la centrale e compaiono solo quando se ne sono staccate (niente accavallamenti)
      const vis = a < 0.5 ? 1 : Math.min(1, Math.max(0, (sp - 0.4) / 0.45)), z = sp < 1 ? ` translateZ(${(-(1 - sp) * Math.min(a, 1) * 260).toFixed(1)}px)` : '';
      el.style.transform = `translate(-50%,-50%) translateX(${sg * lerpK(K.x, a) * sp}%)${z} rotateY(${-sg * lerpK(K.rot, a) * sp}deg) scale(${1 + (lerpK(K.sc, a) - 1) * sp})`;
      el.style.opacity = a < 0.5 ? 1 : lerpK(K.op, a) * vis;
      const bl = lerpK(K.bl, a), br = lerpK(K.br, a);
      el.style.filter = bl > 0.05 ? `brightness(${br}) blur(${bl.toFixed(2)}px)` : (br < 0.999 ? `brightness(${br})` : 'none');
      el.style.zIndex = String(10 - Math.round(a * 3));
      el.style.pointerEvents = a < 2.5 ? 'auto' : 'none';
      el.dataset.d = d.toFixed(2);
      const center = a < 0.5; el.tabIndex = center ? 0 : -1; el.setAttribute('aria-hidden', center ? 'false' : 'true');
    });
    const ci = ((Math.round(pos) % n) + n) % n;
    if (ci !== shown) {
      shown = ci; const p = rosa[ci];
      sq.classList.toggle('portiere', p.ruolo === 'Portiere'); sq.classList.toggle('home', p.ruolo !== 'Portiere'); // sfondo = tessuto della maglia
      count.innerHTML = `<b>${esc(p.cognome)} ${esc(p.nome)}</b><span>${ci + 1} / ${n}</span>`;
    }
  }
  // un solo ciclo: pos insegue target con velocita' massima (carte al secondo) e frenata morbida
  const VMAX = 7, VMAX_DRAG = 9;
  let lastT = 0;
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - (lastT || t)) / 1000) || 0.016; lastT = t;
    const diff = target - pos;
    if (Math.abs(diff) < 0.0008 && !dragging) { pos = target; layout(); lastT = 0; return; }
    const ease = Math.min(1, dt * (dragging ? 18 : 9));
    const step = Math.max(-(dragging ? VMAX_DRAG : VMAX) * dt, Math.min((dragging ? VMAX_DRAG : VMAX) * dt, diff * ease));
    pos += step; layout(); raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  // limite: un comando (freccia, tasto, hover, automatico) al massimo ogni 280 ms e il bersaglio non scappa piu' di 2 carte avanti
  const MIN_STEP = 280; let lastStep = 0;
  const go = (d, user) => {
    const t = performance.now(); if (user && t - lastStep < MIN_STEP) return false;
    lastStep = t; if (user) pauseUntil = t + 10000;
    target = Math.round(target) + Math.sign(d); if (Math.abs(target - pos) > 2) target = Math.round(pos) + 2 * Math.sign(d);
    kick(); return true;
  };
  function autoplay() {
    clearInterval(timer);
    timer = setInterval(() => { if (performance.now() > pauseUntil && !hoverDeck && !dragging && deckVisible && !document.hidden && !reduce) go(1); }, 3000);
  }
  function renderSquad(id) {
    rosa = cat(id).rosa; pos = target = 0; shown = -1;
    deckIn.innerHTML = rosa.map(card).join('');
    cards = [...deckIn.querySelectorAll('.card')];
    layout(); autoplay();
  }
  // trascinamento (mouse e dito): il ventaglio segue il gesto in modo continuo; al rilascio si posa sulla carta piu' vicina
  let dragging = false, sx = 0, startT = 0, moved = false, pid = null, lastX = 0, lastXT = 0, vel = 0;
  const cardPx = () => (cards[0] ? cards[0].offsetWidth : 320) * 0.88;
  // anche partendo da una freccia: se il dito si muove e' un trascinamento, se no e' un tocco sulla freccia
  deck.addEventListener('pointerdown', e => { if (e.button) return; dragging = true; moved = false; sx = lastX = e.clientX; lastXT = performance.now(); startT = target = pos; vel = 0; pid = e.pointerId; });
  deck.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== pid) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 6) { moved = true; deck.classList.add('dragging'); try { deck.setPointerCapture(pid); } catch (_) {} }
    if (!moved) return;
    const now = performance.now(); vel = (e.clientX - lastX) / Math.max(1, now - lastXT); lastX = e.clientX; lastXT = now;
    target = startT - dx / cardPx(); kick();
  });
  const endDrag = () => {
    if (!dragging) return; dragging = false; deck.classList.remove('dragging');
    if (moved) {
      // spinta finale: al massimo una carta in piu', poi si arrotonda alla carta piu' vicina
      const flick = Math.max(-1, Math.min(1, -vel * 0.9));
      target = Math.round(target + flick); pauseUntil = performance.now() + 10000;
    } else target = Math.round(target);
    kick();
  };
  deck.addEventListener('pointerup', endDrag); deck.addEventListener('pointercancel', endDrag);
  // sul telefono il dito «aggancia» l'elemento toccato (maglia, icona): quando il ventaglio prende il trascinamento quell'aggancio
  // si rilascia e l'evento risale fin qui. Conta solo la perdita del trascinamento del ventaglio stesso, se no il gesto si interrompe
  deck.addEventListener('lostpointercapture', e => { if (e.target === deck) endDrag(); });
  deck.addEventListener('click', e => {
    if (moved) { moved = false; e.preventDefault(); return; } // fine di un trascinamento, non un clic
    const b = e.target.closest('.dn'); if (b) { go(+b.dataset.d, true); return; }
    const c = e.target.closest('.card'); if (!c) return; const d = Math.round(+c.dataset.d);
    if (d) { pauseUntil = performance.now() + 10000; target = Math.round(target) + Math.max(-2, Math.min(2, d)); kick(); } else pauseUntil = performance.now() + 10000;
  });
  deck.addEventListener('dragstart', e => e.preventDefault());
  deck.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(1, true); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(-1, true); e.preventDefault(); } });
  // mouse sopra le carte laterali: il ventaglio scorre da quella parte (un passo ogni 700 ms); sulla centrale si ferma
  let hx = 0, hy = 0, hoverTimer = null;
  const sideUnder = () => { const el = document.elementFromPoint(hx, hy); const c = el && el.closest('.card'); const d = c ? Math.round(+c.dataset.d) : 0; return isNaN(d) ? 0 : Math.sign(d); };
  const hoverStop = () => { clearInterval(hoverTimer); hoverTimer = null; };
  deck.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || dragging) return;
    hx = e.clientX; hy = e.clientY;
    if (sideUnder() && !hoverTimer && !e.target.closest('.dn')) hoverTimer = setInterval(() => { const d = sideUnder(); if (!d || dragging) return hoverStop(); go(d, true); }, 700);
    else if (!sideUnder()) hoverStop();
  });
  deck.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hoverDeck = true; });
  deck.addEventListener('pointerleave', () => { hoverDeck = false; hoverStop(); });
  addEventListener('resize', () => layout());
  new IntersectionObserver(([e]) => { deckVisible = e.isIntersecting; }, { threshold: .4 }).observe(deck);
  tabs($('#sq-tabs'), id => { pauseUntil = 0; renderSquad(id); });
  // entrata della sezione giocatori: testi che salgono, poi le carte si aprono dal centro verso i lati
  // durata 0 = subito (prima dava 0/0 = NaN e le carte restavano bloccate in posizioni sbagliate)
  let spreadRaf = 0;
  const spreadTo = (to, delay, ms) => { cancelAnimationFrame(spreadRaf); const from = Number.isFinite(spread) ? spread : 0, t1 = performance.now() + delay;
    (function f(t) { const k = ms > 0 ? Math.min(1, Math.max(0, (t - t1) / ms)) : 1, e = 1 - Math.pow(1 - k, 3); spread = Math.min(1, Math.max(0, from + (to - from) * e)) || 0; layout(); if (k < 1) spreadRaf = requestAnimationFrame(f); })(performance.now()); };
  reveal([$('#squadra .h2'), $('#sq-tabs'), $('#deck-count')], { resetOn: $('#classifica'), also: [$('#deck')], onIn: () => { if (RV) spreadTo(1, 250, 950); }, onOut: () => { if (RV) spreadTo(0, 0, 0); } });

  /* ---------- SPONSOR ---------- */
  const sp = D.sponsor;
  const rowA = sp.filter((_, i) => i % 2 === 0), rowB = sp.filter((_, i) => i % 2 === 1);
  // loghi PRECARICATI: si scaricano e si decodificano in anticipo (dopo l'apertura, o prima se ci si avvicina alla sezione),
  // poi si mostrano tutti insieme gia' pronti: niente loghi che spuntano dal nulla mentre il nastro scorre
  // sponsor con scheda (data/sponsor-info.js): il logo apre la sua pagina in una nuova scheda
  const SI = window.FC5S || {};
  const cells = list => list.map(s => `<button type="button" class="logo-cell" data-slug="${esc(s.slug)}" title="${esc(s.nome)}" aria-label="${esc(s.nome)}: apri la scheda"><img data-src="${s.logo}" alt="" decoding="async"></button>`).join('');
  $('#sp-a').innerHTML = `<div class="belt">${cells(rowA)}</div>`;
  $('#sp-b').innerHTML = `<div class="belt">${cells(rowB)}</div>`;
  const mqA = U.marquee($('#sp-a'), { speed: 30, dir: 1 }), mqB = U.marquee($('#sp-b'), { speed: 30, dir: -1 });
  // entrata: il nastro A scorre verso destra (i loghi arrivano da sinistra), il B verso sinistra: ognuno entra da FUORI
  // schermo dal suo lato. Si muove solo il nastro (le sfumature dei bordi restano ferme), con animazione della GPU
  (function () {
    const sec = $('#sponsor'), rows = [[$('#sp-a'), mqA], [$('#sp-b'), mqB]];
    // lato di partenza = quello da cui arrivano i loghi nel verso ATTUALE del nastro (se l'utente l'ha girato, si segue lui)
    const from = mq => (mq && mq.dir && mq.dir() < 0) ? 1 : -1;
    const mark = () => rows.forEach(([m, mq]) => { m.dataset.from = from(mq) < 0 ? 'l' : 'r'; });
    mark(); if (RV) sec.classList.add('sp-pre'); // nastri fuori schermo fin dal primo disegno
    const slide = () => { sec.classList.remove('sp-pre');
      rows.forEach(([m, mq], i) => { const side = from(mq); m.getAnimations().forEach(a => a.cancel());
        m.animate([{ transform: `translate3d(${side * innerWidth}px,0,0)` }, { transform: 'translate3d(0,0,0)' }],
          { duration: 1500, delay: 120 + i * 140, easing: 'cubic-bezier(.25,.7,.3,1)', fill: 'backwards' }); }); };
    const back = () => { rows.forEach(([m]) => m.getAnimations().forEach(a => a.cancel())); mark(); sec.classList.add('sp-pre'); };
    reveal([$('#sponsor .h2')], { also: [$('#sp-a'), $('#sp-b')], resetOn: $('#club'), onIn: () => { if (RV) slide(); }, onOut: back });
  })();
  /* clic su un logo: la sua scheda si apre a TENDINA sotto le due strisce (niente cambio pagina, niente caricamenti).
     I nastri continuano a girare e il logo scelto sparisce da quelli che scorrono; la scritta d'invito sparisce al primo clic. */
  (function drawer() {
    const sec = $('#sponsor'), dr = $('#sp-drawer'), cardEl = $('#spd-card'), hint = $('#sp-hint'); if (!dr) return;
    const GLOBE = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
    const WA = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5zm0 17.2a7.7 7.7 0 0 1-3.9-1.1l-.3-.2-2.8.8.8-2.7-.2-.3A7.7 7.7 0 1 1 12 19.7z"/></svg>';
    const X = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const tel = n => 'tel:' + n.replace(/[^+\d]/g, ''), ext = ' target="_blank" rel="noopener"';
    let sel = null, swapT = 0;
    const html = slug => {
      const base = D.sponsor.find(x => x.slug === slug) || {}, info = SI[slug] || {}, nome = info.nome || base.nome || '';
      const acts = [
        info.telefono && `<a class="btn btn-gold" href="${tel(info.telefono)}">${U.ICON.phone} Chiama</a>`,
        info.whatsapp && `<a class="btn btn-line" href="https://wa.me/${esc(info.whatsapp)}?text=${encodeURIComponent('Ciao! Vi contatto dal sito del Real Ferentino C5')}"${ext}>${WA} WhatsApp</a>`,
        info.maps && `<a class="btn btn-line" href="${esc(info.maps)}"${ext}>${U.ICON.pin} Indicazioni</a>`,
        info.sito && `<a class="btn btn-line" href="${esc(info.sito)}"${ext}>${GLOBE} Sito web</a>`,
      ].filter(Boolean).join('');
      const rows = [
        info.indirizzo && `<li>${U.ICON.pin}<span>${esc(info.indirizzo)}</span></li>`,
        info.telefono && `<li>${U.ICON.phone}<a href="${tel(info.telefono)}">${esc(info.telefono)}</a>${info.cellulare ? ` · <a href="${tel(info.cellulare)}">${esc(info.cellulare)}</a>` : ''}</li>`,
        info.email && `<li>${U.ICON.mail}<a href="mailto:${esc(info.email)}">${esc(info.email)}</a></li>`,
      ].filter(Boolean).join('');
      const soc = [info.instagram && `<a class="spd-soc" href="${esc(info.instagram)}"${ext} aria-label="Instagram">${U.ICON.ig}</a>`, info.facebook && `<a class="spd-soc" href="${esc(info.facebook)}"${ext} aria-label="Facebook">${U.ICON.fb}</a>`].filter(Boolean).join('');
      return `<button type="button" class="spd-x" aria-label="Chiudi la scheda">${X}</button>
        <div class="spd-media">${info.post ? `<img class="spd-post" src="${esc(info.post)}" alt="Post del Real Ferentino C5 dedicato a ${esc(nome)}">` : `<div class="spd-logo"><img src="${esc(base.logo)}" alt="${esc(nome)}"></div>`}</div>
        <div class="spd-info"><small>${esc(info.ruolo || 'Sponsor')} · Real Ferentino C5</small><h3>${esc(nome)}</h3>
          ${info.descrizione ? `<p>${esc(info.descrizione)}</p>` : '<p class="ph">Scheda in arrivo: presto qui chi sono, dove trovarli e come contattarli.</p>'}
          ${rows ? `<ul class="spd-rows">${rows}</ul>` : ''}${acts ? `<div class="spd-acts">${acts}</div>` : ''}${soc ? `<div class="spd-socs">${soc}</div>` : ''}</div>`;
    };
    const pick = slug => sec.querySelectorAll('.logo-cell').forEach(c => c.classList.toggle('picked', c.dataset.slug === slug));
    const open = slug => {
      const was = sel; sel = slug; pick(slug); hint.classList.add('off');
      clearTimeout(swapT);
      if (was && dr.classList.contains('open')) { cardEl.classList.add('swap'); swapT = setTimeout(() => { cardEl.innerHTML = html(slug); cardEl.classList.remove('swap'); }, 220); }
      else { cardEl.innerHTML = html(slug); dr.classList.add('open'); }
      // la scheda deve vedersi: se esce sotto lo schermo si scorre quanto basta
      setTimeout(() => { const r = dr.getBoundingClientRect(); if (r.bottom > innerHeight - 16) scrollBy({ top: Math.min(r.bottom - innerHeight + 24, r.top - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) - 12), behavior: reduce ? 'auto' : 'smooth' }); }, was ? 260 : 380);
    };
    const close = () => { sel = null; dr.classList.remove('open'); pick(null); hint.classList.remove('off'); };
    sec.addEventListener('click', e => {
      const c = e.target.closest('.logo-cell'); if (c && !e.defaultPrevented) { if (c.dataset.slug !== sel) open(c.dataset.slug); return; }
      if (e.target.closest('.spd-x')) close();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && sel) close(); });
  })();
  let logosOn = false;
  const loadLogos = () => {
    if (logosOn) return; logosOn = true;
    const urls = [...new Set(sp.map(s => s.logo))];
    const show = () => document.querySelectorAll('#sponsor .logo-cell img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); im.classList.add('ok'); });
    Promise.all(urls.map(u => { const i = new Image(); i.decoding = 'async'; i.src = u; return i.decode().catch(() => {}); })).then(show);
    setTimeout(show, 6000); // rete lenta: comunque si mostrano
  };
  addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(loadLogos), 2600), { once: true });
  const nearLogos = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { loadLogos(); nearLogos.disconnect(); } }, { rootMargin: '1600px 0px' });
  nearLogos.observe($('#sponsor'));

  /* ---------- CONTATTI (data/config.js) ---------- */
  const C = window.FC5C || {};
  const igUser = (/instagram\.com\/([^/?#]+)/.exec(C.instagram || '') || [])[1];
  const ask = text => C.whatsapp ? `https://wa.me/${encodeURIComponent(C.whatsapp)}?text=${encodeURIComponent(text)}`
    : C.email ? `mailto:${C.email}?subject=${encodeURIComponent(text)}`
    : igUser ? `https://ig.me/m/${igUser}` : '#contatti'; // il club risponde in DM su Instagram
  const ext = href => /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '';
  const ctaText = { partner: 'Ciao! Vorremmo informazioni per diventare partner del Real Ferentino C5' };
  document.querySelectorAll('[data-cta]').forEach(a => { const h = ask(ctaText[a.dataset.cta]); a.href = h; if (ext(h)) { a.target = '_blank'; a.rel = 'noopener'; } });
  // YouTube si mostra sempre (4° valore = true): finche' manca il link in data/config.js e' un segnaposto disattivato
  const socials = [['Instagram', C.instagram, 'ig'], ['Facebook', C.facebook, 'fb'], ['YouTube', C.youtube, 'yt', true], ['TikTok', C.tiktok, 'tt']].filter(x => x[1] || x[3]);
  const sHref = u => u ? `href="${esc(u)}" target="_blank" rel="noopener"` : 'href="#" aria-disabled="true" title="Canale in arrivo"';
  if (socials.length) $('#ftr-social').innerHTML = socials.map(([n, u, ic]) => `<li><a class="ico-link" ${sHref(u)}>${U.ICON[ic]}${n}${u ? '' : ' · in arrivo'}</a></li>`).join('');
  // footer: email e telefono con le loro icone (finche' mancano restano i segnaposto)
  if (C.email || C.telefono) $('#ftr-contatti').innerHTML = (C.email ? `<li><a class="ico-link" href="mailto:${esc(C.email)}">${U.ICON.mail}${esc(C.email)}</a></li>` : '') + (C.telefono ? `<li><a class="ico-link" href="tel:${esc(C.telefono.replace(/\s/g, ''))}">${U.ICON.phone}${esc(C.telefono)}</a></li>` : '');

  /* ---------- IL CLUB: numeri, salita, schede (Inter: Palmares + More Inter) ---------- */
  /* ---------- LA SOCIETA': schede grandi (foto a sinistra, testo a destra) che cambiano a scatti con un timer.
     Sotto i pallini: quello attivo e' il giglio, gli altri spenti. Si puo' trascinare/scorrere col dito e cliccare i pallini.
     Titoli: tutti della stessa misura, calcolata sul piu' lungo perche' stia su UNA riga (desktop e telefono). ---------- */
  (function societa() {
    const box = $('#soc-c'), dots = $('#soc-dots'); if (!box) return;
    const track = box.querySelector('.sc-track');
    const W = [
      ['Chi siamo', 'assets/foto/club-scudetto.webp', 'La squadra festeggia lo scudetto Under 21', 'chi siamo'],
      ['Cosa facciamo', 'assets/foto/club-allenamento.webp', 'Un allenamento della prima squadra', 'cosa facciamo'],
      ['La nostra storia', 'assets/foto/club-finale-regionale.webp', 'La finale del campionato regionale', 'la nostra storia'],
      ['Dove giochiamo', 'assets/video/hero-partita.webp', 'Una partita in casa', 'dove giochiamo'],
      ['Perché lo facciamo', 'assets/foto/club-presentazione.webp', 'La presentazione della squadra', 'perché lo facciamo'],
    ];
    const N = W.length;
    // testi segnaposto finche' la societa' non manda quelli veri
    const card = ([t, img, alt, k], i) => `<article class="soc-card" aria-roledescription="scheda" aria-label="${i + 1} di ${N}: ${esc(t)}"><figure><img src="${img}" alt="${esc(alt)}" width="1200" height="800" loading="lazy" draggable="false"></figure>
      <div class="soc-txt"><h3>${esc(t)}</h3><p class="ph">[Testo segnaposto: ${esc(k)} — da scrivere con la società. Due o tre frasi: chi è il Real Ferentino Calcio a 5, cosa lo distingue, cosa vuole raccontare a tifosi, famiglie e sponsor.]</p></div></article>`;
    track.innerHTML = W.map(card).join('');
    dots.innerHTML = W.map(([t], i) => `<button type="button" data-i="${i}" aria-label="${esc(t)}"><i></i><img src="assets/logo/giglio-ufficiale.svg" alt=""></button>`).join('');
    const cards = [...track.children], dotEls = [...dots.children];
    /* Posizione continua: ogni scheda si dispone in base alla sua distanza (anche frazionaria) da «pos», ripiegata sul giro
       -> il giro e' infinito nello stesso verso, senza copie da riposizionare. pos insegue target con una molla morbida. */
    let pos = 0, target = 0, raf = 0, lastT = 0, vis = false, hover = false, timer = 0, shown = -1;
    let S = 1; const measure = () => { S = box.clientWidth + parseFloat(getComputedStyle(track).columnGap || 32); track.style.height = Math.max(...cards.map(c => c.offsetHeight)) + 'px'; };
    const layout = () => {
      cards.forEach((c, i) => {
        let d = ((i - pos) % N + N) % N; if (d > N / 2) d -= N;
        const a = Math.abs(d);
        c.style.transform = `translate3d(${(d * S).toFixed(1)}px,0,0) scale(${(1 - Math.min(1, a) * 0.05).toFixed(4)})`;
        c.style.opacity = (1 - Math.min(1, a) * 0.55).toFixed(3);
        c.style.visibility = a > 1.6 ? 'hidden' : 'visible';
        c.setAttribute('aria-hidden', a < 0.5 ? 'false' : 'true');
      });
      const ci = ((Math.round(pos) % N) + N) % N;
      if (ci !== shown) { shown = ci; dotEls.forEach((d, i) => { d.classList.toggle('on', i === ci); d.setAttribute('aria-pressed', i === ci); }); }
    };
    let dragging = false;
    const tick = t => { raf = 0; const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016); lastT = t;
      if (!dragging) { pos += (target - pos) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(target - pos) < 0.0005) pos = target; }
      layout(); if (dragging || pos !== target) raf = requestAnimationFrame(tick); else lastT = 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const goTo = i => { const base = Math.round(target); let dd = ((i - base) % N + N) % N; if (dd > N / 2) dd -= N; target = base + dd; kick(); };
    const run = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (vis && !hover && !dragging && !document.hidden) { target = Math.round(target) + 1; kick(); } }, 5000); };
    dots.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { goTo(+b.dataset.i); run(); } });
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    box.addEventListener('pointerleave', () => { hover = false; });
    // trascinamento: la scheda segue il dito/mouse 1:1; al rilascio la velocita' decide dove posarsi (al massimo 2 schede)
    let sx = 0, sp = 0, moved = false, vx = 0, lx = 0, lt = 0, pid = null;
    box.addEventListener('pointerdown', e => { if (e.button) return; dragging = true; moved = false; pid = e.pointerId; sx = lx = e.clientX; lt = performance.now(); vx = 0; sp = pos; kick(); });
    box.addEventListener('pointermove', e => { if (!dragging || e.pointerId !== pid) return; const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; try { box.setPointerCapture(pid); } catch (_) {} }
      if (!moved) return; const t = performance.now(); vx = vx * 0.7 + ((e.clientX - lx) / Math.max(1, t - lt)) * 0.3; lx = e.clientX; lt = t;
      pos = sp - dx / S; kick(); });
    const end = () => { if (!dragging) return; dragging = false;
      if (moved) { if (performance.now() - lt > 120) vx = 0; const fling = -vx * 1000 / S * 0.28; const base = Math.round(sp);
        let to = Math.round(pos + fling);
        // un trascinamento deciso (oltre ~12% della scheda) passa sempre alla scheda accanto, anche se lento
        if (to === base && Math.abs(pos - sp) > 0.12) to = base + Math.sign(pos - sp);
        target = Math.max(base - 2, Math.min(base + 2, to)); } else target = Math.round(pos);
      kick(); run(); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.addEventListener('lostpointercapture', e => { if (e.target === box) end(); }); // solo la perdita del NOSTRO aggancio: quella della foto toccata arriva qui risalendo
    box.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    box.addEventListener('dragstart', e => e.preventDefault());
    // titoli su una riga, tutti uguali: misura presa dal piu' lungo
    const fit = () => {
      const hs = [...track.querySelectorAll('.soc-txt h3')], sec = $('#societa'); if (!hs.length) return;
      sec.style.setProperty('--sct', '60px');
      const ratio = Math.max(...hs.map(h3 => h3.scrollWidth / Math.max(1, h3.clientWidth)));
      sec.style.setProperty('--sct', Math.max(20, Math.min(60, 60 / ratio * 0.97)).toFixed(1) + 'px');
    };
    const refresh = () => { fit(); measure(); layout(); };
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(refresh, 100); });
    document.fonts && document.fonts.ready.then(refresh);
    cards.forEach(c => c.querySelector('img').addEventListener('load', measure, { once: true }));
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0.35 }).observe(box);
    refresh(); run();
    reveal([$('#societa .h2'), box, dots], { stagger: 0.12 });
  })();

  const prima = cat('prima');
  const storico = [...(D.club.storico || [])].reverse(); // dalla stagione piu' vecchia
  const cap = /^(.*?)\s*\((\d+) gol, al (\d{4})-(\d\d)-(\d\d)\)/.exec(D.club.capocannoniere || '');
  const nums = [
    [Math.max(0, storico.length - 1), 'salti di categoria in due stagioni', '#club-climb'],
    [D.categorie.length, 'squadre: 1° Squadra, Under 21, Under 19', '#squadra'],
    ...(cap ? [[+cap[2], `gol di ${cap[1]}, capocannoniere (al ${cap[5]}/${cap[4]})`, '#squadra']] : []),
    [D.sponsor.length, 'partner al nostro fianco', '#sponsor'],
  ];
  $('#club-nums').innerHTML = nums.map(([n, l, h]) => `<a class="num glass" href="${h}"><b data-n="${n}">${n}</b><span>${esc(l)}</span></a>`).join('');
  // conteggio quando entrano in vista
  if (!reduce) {
    const els = [...document.querySelectorAll('#club-nums b')]; els.forEach(b => b.textContent = '0');
    new IntersectionObserver((en, io) => { if (!en.some(e => e.isIntersecting)) return; io.disconnect();
      const t0 = performance.now(); (function step(t) { const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        els.forEach(b => b.textContent = Math.round(b.dataset.n * e)); if (k < 1) requestAnimationFrame(step); })(t0); }, { threshold: .4 }).observe($('#club-nums'));
  }
  const me = prima.classifica.find(r => r.ferentino);
  $('#club-climb').innerHTML = storico.map((x, i) => {
    const m = /^(\d{4})-(\d\d)\s+Calcio a 5\s+(Serie \S+)\s*(.*)$/.exec(x) || [];
    const now = i === storico.length - 1;
    const extra = now && me ? `<em>Oggi ${me.pos}° con ${me.pt} punti dopo ${me.g} giornate</em>` : '';
    return `<li class="${now ? 'now' : ''}"><small>${m[1] ? m[1] + '/' + m[2] : ''}</small><b>${esc(m[3] || x)}</b><span>${esc((m[4] || '').replace(/ Girone /, ' · Girone '))}</span>${extra}</li>`;
  }).join('');
  (function climb() {
    const ol = $('#club-climb'), lis = ol ? [...ol.querySelectorAll('li')] : []; if (!lis.length) return;
    ol.classList.add('js');
    ol.insertAdjacentHTML('beforeend', '<span class="cl-track" aria-hidden="true"></span><span class="cl-fill" aria-hidden="true"></span><img class="cl-mark" src="assets/logo/giglio-ufficiale.svg" alt="" aria-hidden="true">');
    const track = ol.querySelector('.cl-track'), fill = ol.querySelector('.cl-fill'), mark = ol.querySelector('.cl-mark');
    let pts = [], vert = false, p = 0, cur = RV ? 0 : 1, raf = 0, vis = false;
    // centro di ogni pallino (li::before: 16px, a sinistra, 2px dall'alto; 4px su telefono)
    const measure = () => { vert = getComputedStyle(ol).gridTemplateColumns.split(' ').length === 1;
      // centro reale di ogni pallino (li::before) e linea disegnata da qui: pallini e linea combaciano sempre
      // il pallino e' content-box: larghezza vera = width + bordi (16 + 2+2 = 20), il centro sta a meta' di QUELLA
      pts = lis.map(li => { const cs = getComputedStyle(li, '::before'), bw = parseFloat(cs.borderLeftWidth) || 0, w = (parseFloat(cs.width) || 16) + (cs.boxSizing === 'border-box' ? 0 : 2 * bw);
        return { x: li.offsetLeft + (parseFloat(cs.left) || 0) + w / 2, y: li.offsetTop + (parseFloat(cs.top) || 0) + w / 2 }; });
      const o = pts[0], z = pts[pts.length - 1];
      if (vert) Object.assign(track.style, { left: o.x - 1 + 'px', top: o.y + 'px', width: '2px', height: z.y - o.y + 'px' });
      else Object.assign(track.style, { left: o.x + 'px', top: o.y - 1 + 'px', height: '2px', width: z.x - o.x + 'px' }); };
    const draw = () => {
      const n = pts.length, t = cur * (n - 1), i = Math.max(0, Math.min(n - 2, Math.floor(t))), f = t - i, a = pts[i], b = pts[i + 1] || a;
      const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, o = pts[0];
      if (vert) Object.assign(fill.style, { left: o.x - 1 + 'px', top: o.y + 'px', width: '2px', height: y - o.y + 'px' });
      else Object.assign(fill.style, { left: o.x + 'px', top: o.y - 1 + 'px', height: '2px', width: x - o.x + 'px' });
      mark.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
      lis.forEach((li, k) => li.classList.toggle('on', t >= k - 0.04));
    };
    // appena il box entra in vista il giglio percorre tutta la salita da solo (~1,6 s); risalendo sopra il box torna indietro
    const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    let lt = 0, prog = cur;
    const step = t => { raf = 0; const dt = Math.min(0.05, lt ? (t - lt) / 1000 : 0.016); lt = t;
      prog = p > prog ? Math.min(p, prog + dt / 1.6) : Math.max(p, prog - dt / 0.6); cur = ease(prog); draw();
      if (prog !== p) raf = requestAnimationFrame(step); else lt = 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    if (RV) new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { p = 1; setTimeout(kick, 250); } else if (e.boundingClientRect.top > 0) { p = 0; kick(); }
    }, { rootMargin: '0px 0px -8% 0px' }).observe(ol);
    addEventListener('resize', () => { measure(); draw(); });
    measure(); if (!RV) cur = 1; draw();
  })();
  // foto del club a rotazione (dal Drive del cliente), con didascalia; ferma fuori schermo e con «riduci movimento»
  (function slides() {
    const pics = [...document.querySelectorAll('.club-bg picture')], cap = $('#club-cap'); if (pics.length < 2 || reduce) return;
    let i = 0, timer = null;
    const go = () => { pics[i].classList.remove('on'); i = (i + 1) % pics.length; const img = pics[i].querySelector('img'); img.loading = 'eager';
      pics[i].classList.add('on'); cap.textContent = pics[i].dataset.cap; };
    new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = setInterval(go, 6000); }).observe($('#club'));
  })();
  const nextHome = prima.partite.filter(m => m.casa === U.FER && !U.isPast(m)).sort((a, b) => U.kickoff(a) - U.kickoff(b))[0];
  const when = m => { const p = U.dParts(m); return `${U.GG[p.dow].toLowerCase()} ${p.d} ${U.MESI_L[p.mo - 1].toLowerCase()}${m.ora ? ' alle ' + m.ora : ''}`; };

  /* ---------- MERCH (Inter: Home kit in evidenza · Roma: tab per maglia) ---------- */
  const KITS = [
    // per ora il club vende solo la sciarpa; le maglie (fronte/retro) restano supportate: { id, label, name, desc } con assets/merch/<id>-fronte/retro.webp
    { id: 'sciarpa', label: 'Sciarpa', name: 'Sciarpa ufficiale', foto: 'assets/merch/sciarpa.webp', desc: 'Crema con le righe bordeaux e oro, il giglio e le frange: da portare al palazzetto e non solo.' },
  ];
  // due riquadri della stessa misura: la sciarpa (foto, descrizione, richiesta) e i wallpaper del club (gli stessi di
  // Instagram, in rotazione, da scaricare)
  (function merch() {
    const k = KITS[0], box = $('#mk'), tabs = $('#mk-tabs'); if (tabs) tabs.remove();
    const h = ask(`Ciao! Vorrei informazioni sulla ${k.name.toLowerCase()} del Ferentino C5`), pr = C.prezzo_sciarpa;
    const WP = [1, 2, 3].map(i => ({ prev: `assets/wallpaper/anteprima-${i}.webp`, file: `assets/wallpaper/ferentino-c5-wallpaper-${i}.jpg` }));
    const DL = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
    box.className = 'mk2';
    box.innerHTML = `
      <article class="mk-card">
        <div class="media"><img src="${k.foto}" alt="La sciarpa ufficiale del Ferentino Calcio a 5, crema con righe bordeaux e oro e il giglio" width="960" height="1280" loading="lazy"></div>
        <div class="body"><small>Disponibile ora</small><h3>${esc(k.name)}</h3><p>${esc(k.desc)}</p>
          <div class="row"><a class="btn" href="${h}"${ext(h)}>${igUser && !C.whatsapp && !C.email ? U.ICON.ig : U.ICON.chat} Richiedi la tua</a><span class="tag">${pr ? esc(pr) : 'Prezzo su richiesta'}</span></div></div>
      </article>
      <article class="mk-card">
        <div class="media wp">${WP.map((w, i) => `<img src="${w.prev}" alt="${i ? '' : 'Wallpaper ufficiale del Ferentino C5 per il telefono'}" width="540" height="960" loading="lazy"${i ? '' : ' class="on"'}>`).join('')}</div>
        <div class="body"><small>Gratis · per il telefono</small><h3>Wallpaper ufficiali</h3><p>Il giglio ricamato sul bordeaux del club, gli stessi sfondi pubblicati su Instagram: scegli il tuo e portalo sempre con te.</p>
          <div class="row"><button type="button" class="btn" id="wp-dl" aria-haspopup="dialog">${DL} Scarica lo sfondo</button>
            <div class="dots" role="group" aria-label="Scegli lo sfondo">${WP.map((_, i) => `<button type="button" data-i="${i}" aria-label="Sfondo ${i + 1}" aria-pressed="${!i}"></button>`).join('')}</div></div></div>
      </article>`;
    const imgs = [...box.querySelectorAll('.media.wp img')], dots = [...box.querySelectorAll('.dots button')], dl = $('#wp-dl');
    let cur = 0, timer = null;
    const show = i => { cur = (i + WP.length) % WP.length; imgs.forEach((im, k2) => im.classList.toggle('on', k2 === cur)); dots.forEach((d, k2) => d.setAttribute('aria-pressed', k2 === cur));
    };
    // pop-up: i tre sfondi affiancati, si sceglie quale scaricare
    const X = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const md = document.createElement('div'); md.className = 'wp-modal'; md.id = 'wp-modal'; md.hidden = true;
    md.setAttribute('role', 'dialog'); md.setAttribute('aria-modal', 'true'); md.setAttribute('aria-labelledby', 'wpm-t');
    md.innerHTML = `<div class="wpm-box"><button type="button" class="wpm-x" aria-label="Chiudi">${X}</button><h3 id="wpm-t">Scegli il tuo sfondo</h3>
      <div class="wpm-grid">${WP.map((w, i) => `<a class="wpm-item" href="${w.file}" download="ferentino-c5-wallpaper-${i + 1}.jpg"><img src="${w.prev}" alt="Sfondo ${i + 1}" width="540" height="960" loading="lazy"><span>${DL} Scarica</span></a>`).join('')}</div></div>`;
    document.body.appendChild(md);
    let back = null;
    const openM = () => { back = document.activeElement; md.hidden = false; document.documentElement.classList.add('wpm-open'); requestAnimationFrame(() => md.classList.add('on')); setTimeout(() => md.querySelector('.wpm-item').focus({ preventScroll: true }), 60); };
    const closeM = () => { md.classList.remove('on'); document.documentElement.classList.remove('wpm-open'); setTimeout(() => { md.hidden = true; }, 260); if (back) back.focus({ preventScroll: true }); };
    dl.addEventListener('click', openM);
    md.addEventListener('click', e => { if (e.target === md || e.target.closest('.wpm-x')) closeM(); else if (e.target.closest('.wpm-item')) setTimeout(closeM, 400); });
    addEventListener('keydown', e => { if (!md.hidden && e.key === 'Escape') closeM(); });
    const run = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(cur + 1), 3500); };
    box.querySelector('.dots').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { show(+b.dataset.i); run(); } });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) run(); else clearInterval(timer); }).observe(box);
  })();

  // Academy: i loghi in 3D (js/academy3d.js) guidano l'entrata; se il 3D non parte entro 6 s, testo e loghi si mostrano fermi
  (function () { const s = $('#academy'); if (!s) return; setTimeout(() => { if (!s.classList.contains('ac3d')) s.classList.add('in', 'done'); }, 6000); })();
  /* ---------- FC5 × Academy: pulsanti di contatto (i contatti dell'academy vanno in data/config.js) ---------- */
  (function academy() {
    const box = $('#ac-btns'); if (!box) return;
    const A = C.academy || {}, msg = encodeURIComponent('Ciao! Vorrei informazioni per iscrivere mio figlio all’Academy');
    const WA = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5zm0 17.2a7.7 7.7 0 0 1-3.9-1.1l-.3-.2-2.8.8.8-2.7-.2-.3A7.7 7.7 0 1 1 12 19.7z"/></svg>';
    const b = [
      `<a class="btn" href="${A.whatsapp ? `https://wa.me/${esc(A.whatsapp)}?text=${msg}` : '#academy'}"${A.whatsapp ? ' target="_blank" rel="noopener"' : ' aria-disabled="true" title="Numero in arrivo"'}>${WA} WhatsApp</a>`,
      `<a class="btn" href="${A.telefono ? `tel:${esc(A.telefono.replace(/\s/g, ''))}` : '#academy'}"${A.telefono ? '' : ' aria-disabled="true" title="Numero in arrivo"'}>${U.ICON.phone} Chiama</a>`,
      `<a class="btn ghost" href="${esc(A.instagram || 'https://www.instagram.com/academy.s.m.ferentino/')}" target="_blank" rel="noopener">${U.ICON.ig} Instagram</a>`,
      `<a class="btn ghost" href="${A.email ? `mailto:${esc(A.email)}?subject=${msg}` : '#academy'}"${A.email ? '' : ' aria-disabled="true" title="Email in arrivo"'}>${U.ICON.mail} Email</a>`,
    ];
    box.innerHTML = b.join('');
  })();

  // entrate di «Piu' di una squadra» e «Indossa i nostri colori»
  reveal([$('.club-in .h2'), $('.club-in .lead')]);
  reveal(all('#club-nums .num'), { base: 0.1 });
  reveal([$('#club-climb'), $('.club-more')], { base: 0.1 });
  reveal([$('#merch .h2'), ...all('#mk .mk-card')], { stagger: 0.12 });

  /* ---------- FASCIA CTA (Roma/Juventus: in fondo prima del footer) ---------- */
  const soc = socials;
  $('#cta-grid').innerHTML = [
    `<div class="cta"><h3>${nextHome ? `${U.GG[U.dParts(nextHome).dow]} ${U.dParts(nextHome).d} ${U.MESI[U.dParts(nextHome).mo - 1]}${nextHome.ora ? '<span class="sep"> · </span><span class="t">' + nextHome.ora + '</span>' : ''}` : 'Ci vediamo al campo'}</h3><p>${nextHome ? `Real Ferentino contro ${esc(U.short(nextHome.ospite))}, all’ITIS Don Giuseppe Morosini.` : 'Le partite in casa si giocano all’ITIS Don Giuseppe Morosini.'}</p><a class="btn btn-line" href="${U.mapsUrl({ campo: 'ITIS Don Giuseppe Morosini', indirizzo: 'Via Casilina Sud 189, Ferentino (FR)' })}" target="_blank" rel="noopener">${U.ICON.pin} Indicazioni</a></div>`,
    `<div class="cta gold"><h3>Unisciti alla famiglia</h3><p>${D.sponsor.length} aziende di Ferentino tifano con noi. <span style="white-space:nowrap">Manca la tua.</span></p><div class="soc">`
      + `<a class="btn btn-gold" href="${C.email ? `mailto:${esc(C.email)}?subject=${encodeURIComponent('Diventare partner del Real Ferentino C5')}` : '#contatti'}">${U.ICON.mail} Email</a>`
      + `<a class="btn btn-line" href="${C.telefono ? `tel:${esc(C.telefono.replace(/\s/g, ''))}` : '#contatti'}">${U.ICON.phone} Telefono</a></div></div>`,
    `<div class="cta"><h3>Seguici</h3><p>Risultati, convocazioni e dietro le quinte, partita dopo partita.</p>${soc.length ? `<div class="soc">${soc.map(([n, u, ic]) => `<a class="btn btn-line" ${sHref(u)}>${U.ICON[ic]} ${n}</a>`).join('')}</div>` : '<p class="ph">Instagram, Facebook e TikTok: link in arrivo</p>'}</div>`,
  ].join('');
  reveal(all('#cta-grid .cta'), { stagger: 0.12 });

  /* ---------- HERO: social e badge della prossima partita (in basso a sinistra, rif. allegato «Next game») ---------- */
  (function heroSide() {
    const nx = $('#hv-next'), so = $('#hv-soc'); if (!nx) return;
    const m = sorted(cat('prima')).find(x => !U.isPast(x));
    if (m) {
      const p = U.dParts(m), home = m.casa === U.FER, opp = U.short(home ? m.ospite : m.casa);
      nx.innerHTML = `<span class="hn-h">${U.ICON.cal}Prossima partita</span><span class="hn-d">${U.GG[p.dow]} ${p.d} ${U.MESI_L[p.mo - 1]}</span><span class="hn-t">${m.ora || 'Orario in arrivo'}</span><span class="hn-v">${home ? 'In casa' : 'In trasferta'} · ${esc(opp)}</span>`;
      nx.setAttribute('aria-label', `Prossima partita: ${U.GG[p.dow]} ${p.d} ${U.MESI_L[p.mo - 1]}${m.ora ? ' alle ' + m.ora : ''}, contro ${opp}`);
    } else nx.hidden = true;
    // riga «In casa · avversario» sempre su UNA riga: il badge si allarga fino al suo massimo, oltre si rimpicciolisce il testo
    const fitV = () => { const v = nx.querySelector('.hn-v'); if (!v) return; v.style.fontSize = '';
      const fs = parseFloat(getComputedStyle(v).fontSize), r = v.scrollWidth / Math.max(1, v.clientWidth); if (r > 1.001) v.style.fontSize = Math.max(9, fs / r * 0.97).toFixed(1) + 'px'; };
    // anche il sottotitolo oro sotto «Ferentino C5»: sempre una riga
    const fitT = () => { const t = $('.hero .ttl'); if (!t) return; t.style.fontSize = ''; const fs = parseFloat(getComputedStyle(t).fontSize), r = t.scrollWidth / Math.max(1, t.clientWidth); if (r > 1.001) t.style.fontSize = Math.max(8, fs / r * 0.97).toFixed(1) + 'px'; };
    // titolo «Real Ferentino Calcio a 5» su UNA riga: grande come prima, si rimpicciolisce solo se non entra nello schermo
    const fitWM = () => { const wm = $('.hero .wordmark'), one = wm && wm.querySelector('.wm-one'); if (!one) return;
      const mob = innerWidth <= 900, avail = innerWidth * (mob ? 0.92 : 0.86);
      // misura a una grandezza data, su 1 o 2 righe (2 righe = telefono: «Real Ferentino» / «Calcio a 5»)
      const fit = two => { wm.classList.toggle('one-line', !two); wm.style.fontSize = '';
        const fs = parseFloat(getComputedStyle(wm).fontSize), r = one.getBoundingClientRect(); let k = Math.min(1, avail / r.width);
        if (mob) { const sub = $('.hero .ttl'), side = $('.hv-side').getBoundingClientRect();
          const room = side.top - r.top - (sub ? sub.offsetHeight + 8 : 0) - 14; if (r.height > 0) k = Math.min(k, room / r.height); }
        return Math.max(18, fs * k); };
      if (!mob) { const f1 = fit(false); wm.style.fontSize = f1.toFixed(1) + 'px'; return; }
      // telefono: due righe di norma; su schermi molto bassi una riga sola se viene piu' grande
      const f2 = fit(true), f1 = fit(false), two = f2 >= f1 * 0.95;
      wm.classList.toggle('one-line', !two); wm.style.fontSize = (two ? f2 : f1).toFixed(1) + 'px'; };
    const fitAll = () => { fitWM(); fitV(); fitT(); };
    fitAll(); addEventListener('resize', fitAll); document.fonts && document.fonts.ready.then(fitAll);
    so.innerHTML = socials.map(([n, u, ic]) => `<a ${sHref(u)} aria-label="${n}${u ? ' (si apre in una nuova scheda)' : ': canale in arrivo'}">${U.ICON[ic]}</a>`).join('');
  })();
})();
