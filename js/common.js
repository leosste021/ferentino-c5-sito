/* Funzioni condivise tra home e calendario */
(function () {
  const D = window.FC5;
  const FER = D.club.nome;
  const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];
  const MESI_L = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  const GG = ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'];

  // data/ora della partita come istante assoluto, ora italiana (CET in inverno, CEST in estate)
  function kickoff(m) {
    const [y, mo, d] = m.data.split('-').map(Number);
    const [hh, mm] = (m.ora || '00:00').split(':').map(Number);
    const probe = new Date(Date.UTC(y, mo - 1, d, 12));
    const romeHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }).format(probe));
    const offset = romeHour - 12; // 1 o 2
    return new Date(Date.UTC(y, mo - 1, d, hh - offset, mm));
  }
  const dParts = m => { const [y, mo, d] = m.data.split('-').map(Number); return { y, mo, d, dow: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() }; };
  const pad = n => String(n).padStart(2, '0');
  const isPast = m => !!m.risultato || kickoff(m).getTime() + 2 * 3600e3 < Date.now();
  const short = n => n === FER ? 'Real Ferentino' : n;

  function mapsUrl(m) {
    const q = [m.campo, m.indirizzo].filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }

  function ics(list, filename) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const esc = s => String(s || '').replace(/[,;\\]/g, m => '\\' + m);
    const ev = list.filter(m => m.ora).map(m => {
      const { y, mo, d } = dParts(m); const [hh, mm] = m.ora.split(':');
      return ['BEGIN:VEVENT', `UID:fc5-${m.data}-${hh}${mm}-${(m.casa + m.ospite).replace(/\W/g, '').slice(0, 30)}@realferentinoc5`, `DTSTAMP:${stamp}`,
        `DTSTART;TZID=Europe/Rome:${y}${pad(mo)}${pad(d)}T${hh}${mm}00`, 'DURATION:PT2H',
        `SUMMARY:${esc(short(m.casa) + ' - ' + short(m.ospite))}`, `LOCATION:${esc([m.campo, m.indirizzo].filter(Boolean).join(', '))}`, 'END:VEVENT'].join('\r\n');
    });
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Real Ferentino C5//Calendario//IT', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
    a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  }

  const ICON = {
    cal: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>', // uguale a «Sincronizza calendario»
    pin: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    left: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5l7 7-7 7"/></svg>',
    mail: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 7 8.5-7"/></svg>',
    phone: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
    chat: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-linecap="round" stroke-width="2.6"/></svg>',
    ig: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
    fb: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.6V21h3z"/></svg>',
    yt: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.7 4.7 12 4.7 12 4.7s-6.7 0-8.5.5a2.8 2.8 0 0 0-2 2C1 9 1 12 1 12s0 3 .5 4.8a2.8 2.8 0 0 0 2 2c1.8.5 8.5.5 8.5.5s6.7 0 8.5-.5a2.8 2.8 0 0 0 2-2C23 15 23 12 23 12s0-3-.5-4.8zM9.8 15.3V8.7l5.7 3.3-5.7 3.3z"/></svg>',
    tt: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v3.1c-1.4.1-2.6-.3-3.9-1.1v5.9c0 7.4-8.1 9.7-11.3 4.4-2.1-3.4-.8-9.3 6-9.5v3.3c-.5.1-1.1.2-1.6.4-1.5.5-2.4 1.5-2.1 3.2.5 3.3 6.6 4.2 6.1-2.2V3h2.9z"/></svg>',
  };

  // header: diventa pieno dopo l'hero e segna la sezione attiva
  function header() {
    const h = document.querySelector('.hdr'); if (!h) return;
    const always = h.dataset.solid === '1';
    const links = [...h.querySelectorAll('nav a[href*="#"]')];
    let closeMenu = () => {};
    const onScroll = () => {
      // durante l'apertura dell'hero (mura + zoom + titolo) l'header non c'e': solo il menu in alto a destra (come ZOO);
      // sopra le mura il pulsante e' bordeaux, sopra il video bianco. Finito l'hero torna l'header completo.
      const heroEl = document.querySelector('.hero:not(.static)'); let intro = false, light = false;
      if (heroEl) { const span = heroEl.offsetHeight - innerHeight; const pr = (scrollY - heroEl.offsetTop) / span; intro = pr < 0.95; light = pr < 0.2;
        // l'header in alto compare solo dopo la fascia col giglio sotto «Scorri» (nella hero c'e' la navbar verticale)
        const cinta = document.querySelector('.cinta'); if (cinta) { const r = cinta.getBoundingClientRect(); intro = r.top + r.height / 2 > 0; } }
      const menuOpen = document.body.classList.contains('menu-open');
      if (!intro && menuOpen && innerWidth > 1100) closeMenu();
      h.classList.toggle('intro', intro); h.classList.toggle('light', light && !menuOpen);
      h.classList.toggle('solid', always || (!intro && scrollY > 10));
      let cur = null;
      for (const a of links) { const id = a.getAttribute('href').split('#')[1]; const el = document.getElementById(id); if (el) { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.4) cur = a; } }
      if (!always) links.forEach(a => { a.classList.toggle('on', a === cur); if (a === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    };
    let tick = false; addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; onScroll(); }); } }, { passive: true }); onScroll();
    // menu a tutto schermo (mobile/tablet)
    const burger = h.querySelector('.burger'), menu = document.getElementById('menu');
    if (!burger || !menu) return;
    let menuT;
    const set = open => {
      burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
      // il menu scende dall'alto (tendina che si srotola); in chiusura risale, poi si nasconde
      clearTimeout(menuT); menu.classList.remove('closing');
      if (open) menu.hidden = false;
      else if (!menu.hidden) { menu.classList.add('closing'); menuT = setTimeout(() => { menu.hidden = true; menu.classList.remove('closing'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260); }
      document.body.classList.toggle('menu-open', open);
      onScroll();
      if (open) menu.querySelector('a').focus(); else burger.focus({ preventScroll: true });
    };
    closeMenu = () => set(false);
    burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', e => { if (!menu.hidden && !menu.classList.contains('closing') && innerWidth > 1100 && !e.target.closest('#menu,.burger')) set(false); }); // tendina: chiude cliccando fuori
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) set(false); });
    // Tab resta tra menu e pulsante di chiusura
    menu.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return; const f = [...menu.querySelectorAll('a')]; const lastEl = f[f.length - 1];
      if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); burger.focus(); }
    });
    burger.addEventListener('keydown', e => { if (e.key === 'Tab' && e.shiftKey && !menu.hidden) { e.preventDefault(); const f = menu.querySelectorAll('a'); f[f.length - 1].focus(); } else if (e.key === 'Tab' && !e.shiftKey && !menu.hidden) { e.preventDefault(); menu.querySelector('a').focus(); } });
  }

  /* Striscia a loop infinito, senza frecce.
     E' un contenitore con scorrimento NATIVO (dito, trackpad, rotellina funzionano come ovunque):
     da sola avanza piano; col mouse sui bordi scorre verso quel bordo, al centro si ferma;
     appena l'utente la tocca o la scorre si ferma e riparte dopo qualche secondo.
     Le copie del nastro servono solo al loop: nascoste agli screen reader e fuori dal Tab. */
  function marquee(root, { speed = 38, dir = -1, edge = 0.2, max = 520 } = {}) {
    const belt = root.querySelector('.belt');
    const items = [...belt.children];
    const setW = belt.scrollWidth;
    if (!setW) return;
    // almeno 3 giri e 3 schermi di nastro: c'e' sempre spazio per scorrere in entrambi i versi
    const copies = Math.max(3, Math.ceil((root.clientWidth * 3) / setW) + 1);
    for (let c = 1; c < copies; c++) items.forEach(it => {
      // copie nascoste agli screen reader e fuori dal Tab, ma CLICCABILI (all'apertura si vede proprio una copia)
      const k = it.cloneNode(true); k.setAttribute('aria-hidden', 'true');
      k.querySelectorAll('a,button').forEach(b => b.tabIndex = -1); if (k.matches('a,button')) k.tabIndex = -1;
      belt.appendChild(k);
    });
    // TELEFONI/TABLET: il nastro si muove con transform (lo disegna la GPU) invece di riscrivere scrollLeft a ogni fotogramma:
    // su iPhone scrivere la posizione di scorrimento di un elemento mentre si scorre la pagina blocca lo scorrimento inerziale.
    // Il dito trascina il nastro in orizzontale (in verticale scorre la pagina, touch-action: pan-y); dopo il gesto il nastro
    // riprende nel verso del trascinamento.
    if (matchMedia('(hover: none)').matches) {
      root.classList.add('touch'); root.scrollLeft = 0;
      let x = setW, sp = speed * (dir < 0 ? 1 : -1), vv = 0, lastT = performance.now(), visible = true, pauseTo = 0;
      let st = null, moved2 = false, vx = 0, lx = 0, lt = 0;
      const lo = setW * 0.5, hi = setW * (copies - 1.5);
      const put = () => { if (x < lo) x += setW; else if (x > hi) x -= setW; belt.style.transform = `translate3d(${-x}px,0,0)`; };
      put();
      root.addEventListener('pointerdown', e => { st = { x: e.clientX, y: e.clientY, bx: x }; moved2 = false; vx = 0; lx = e.clientX; lt = performance.now(); });
      root.addEventListener('pointermove', e => {
        if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
        if (!moved2) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { moved2 = true; try { root.setPointerCapture(e.pointerId); } catch (_) {} } else if (Math.abs(dy) > 8) { st = null; return; } else return; }
        const t = performance.now(); vx = (e.clientX - lx) / Math.max(1, t - lt); lx = e.clientX; lt = t;
        x = st.bx - dx; put(); pauseTo = t + 1e9;
      });
      const up = () => { if (!st) return; if (moved2) { if (Math.abs(vx) > 0.05) sp = -Math.sign(vx) * speed; vv = -vx * 1000; pauseTo = performance.now() + 2500; } st = null; };
      root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
      root.addEventListener('click', e => { if (moved2) { e.preventDefault(); e.stopPropagation(); moved2 = false; } }, true);
      root.addEventListener('dragstart', e => e.preventDefault());
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(root);
      const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
      (function tk(t) {
        const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
        if (visible && !document.hidden && !st) {
          vv *= Math.pow(0.04, dt); // inerzia del lancio che si spegne
          const base = (reduceM || t < pauseTo) ? 0 : sp;
          if (Math.abs(vv) > 5 || base) { x += (vv + base) * dt; put(); }
        }
        requestAnimationFrame(tk);
      })(performance.now());
      return { stop() {}, dir: () => -Math.sign(sp || 1) }; // +1 = i loghi vanno verso destra
    }
    let pos = setW, set = -1, hover = 0, v = 0, last = performance.now(), alive = true, onScreen = true, focus = false;
    let userUntil = 0, down = false, drag = null, dragged = false;
    let auto = -speed * dir; // velocita' automatica (px/s su scrollLeft): dopo uno scorrimento prende il verso dell'utente
    // dopo un gesto dell'utente (scroll, trackpad, trascinamento) la regola «mouse sui bordi» si spegne finche' il mouse non esce:
    // altrimenti la direzione dipenderebbe da dove sta il cursore e non dal gesto
    let userDir = false;
    const setDir = d => { if (d) { auto = Math.sign(d) * speed; userDir = true; hover = 0; } };
    root.scrollLeft = pos;
    const now = () => performance.now();
    const pauseUser = ms => { userUntil = now() + ms; };
    // il loop: si riporta il nastro nella copia centrale (stessa immagine, invisibile)
    const wrap = () => {
      const sl = root.scrollLeft;
      if (sl < setW * 0.5) { root.scrollLeft = sl + setW; pos = root.scrollLeft; set = pos; }
      else if (sl > setW * (copies - 1.5)) { root.scrollLeft = sl - setW; pos = root.scrollLeft; set = pos; }
    };
    root.addEventListener('scroll', () => {
      // uno scroll che non abbiamo fatto noi = l'utente: pausa
      if (Math.abs(root.scrollLeft - set) > 3) {
        const d = root.scrollLeft - pos; if (Math.abs(d) > 2 && Math.abs(d) < setW / 2) setDir(d);
        pos = root.scrollLeft; set = pos; pauseUser(down ? 1e9 : 2500);
      }
    }, { passive: true });
    let idle; root.addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(() => { if (!down) wrap(); }, 140); }, { passive: true });
    root.addEventListener('touchstart', () => { down = true; pauseUser(1e9); }, { passive: true });
    root.addEventListener('touchend', () => { down = false; pauseUser(2500); }, { passive: true });
    // trackpad / rotellina orizzontale (o Shift+rotella): il verso si legge dal gesto stesso
    root.addEventListener('wheel', e => { const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0); if (dx) { setDir(dx); pauseUser(2000); } }, { passive: true });
    // mouse: bordi = scorrimento, trascinamento come col dito
    root.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (drag) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) dragged = true; if (dragged) { const d = (drag.sl - dx) - root.scrollLeft; if (Math.abs(d) > 1) setDir(d); root.scrollLeft = drag.sl - dx; pos = root.scrollLeft; set = pos;
        const tn = performance.now(); drag.v = (e.clientX - drag.lx) / Math.max(1, tn - drag.lt); drag.lx = e.clientX; drag.lt = tn; } return; }
      if (userDir) return; // dopo un gesto: continua nel verso dell'utente
      if (!rect) rect = root.getBoundingClientRect(); const p = (e.clientX - rect.left) / rect.width;
      if (p < edge) hover = -max * ((edge - p) / edge);
      else if (p > 1 - edge) hover = max * ((p - (1 - edge)) / edge);
      else hover = 0;
      hover = hover || 1e-9; // al centro: fermo
    });
    let rect = null; // misura della striscia: presa al primo movimento, buttata a scroll/resize
    addEventListener('scroll', () => { rect = null; }, { passive: true }); addEventListener('resize', () => { rect = null; });
    root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hover = 0; rect = null; userDir = false; } });
    root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; drag = { x: e.clientX, sl: root.scrollLeft, lx: e.clientX, lt: performance.now(), v: 0 }; dragged = false; root.classList.add('drag'); });
    // al rilascio il nastro prosegue per inerzia (la velocita' del gesto) e rallenta fino alla velocita' normale
    addEventListener('pointerup', () => { if (drag) { if (dragged && performance.now() - drag.lt < 120) v = Math.max(-3200, Math.min(3200, -drag.v * 1000)); drag = null; root.classList.remove('drag'); wrap(); } });
    root.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    root.addEventListener('dragstart', e => e.preventDefault());
    // tastiera: il browser porta in vista l'elemento a fuoco da solo; qui ci si ferma
    root.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) focus = true; });
    root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) { focus = false; wrap(); } });
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }).observe(root);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(t) {
      if (!alive) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const busy = down || drag || focus || now() < userUntil;
      const target = busy ? 0 : hover ? (Math.abs(hover) < 1 ? 0 : hover) : (reduce ? 0 : auto);
      v += (target - v) * Math.min(1, dt * (Math.abs(v) > Math.abs(target) + 60 ? 2.2 : 6)); // dopo un lancio frena piano (inerzia)
      if (onScreen && !busy && Math.abs(v) > 0.5) {
        pos += v * dt;
        if (pos < setW * 0.5) pos += setW; else if (pos > setW * (copies - 1.5)) pos -= setW; // loop sulla posizione nota
        root.scrollLeft = pos; set = pos; // solo scrittura: rileggere forzerebbe il layout a ogni fotogramma
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return { stop() { alive = false; }, dir: () => -Math.sign(auto || 1) }; // +1 = i loghi vanno verso destra (scrollLeft che cala)
  }

  /* Tab accessibili: role tab/tablist, aria-selected, frecce sinistra/destra, Home/End.
     onPick(id) disegna il pannello. */
  function tabs(el, list, onPick, initial) {
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let cur = initial;
    const paint = () => {
      el.querySelectorAll('[role=tab]').forEach(b => { const on = b.dataset.id === cur; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    };
    el.setAttribute('role', 'tablist');
    el.innerHTML = list.map(c => `<button type="button" role="tab" data-id="${esc(c.id)}">${esc(c.label)}</button>`).join('');
    const pick = (id, focus) => { if (id === cur && !focus) return; cur = id; paint(); if (focus) el.querySelector(`[data-id="${id}"]`).focus(); onPick(id); };
    el.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b && b.dataset.id !== cur) pick(b.dataset.id); });
    el.addEventListener('keydown', e => {
      const ids = list.map(c => c.id); let i = ids.indexOf(cur);
      if (e.key === 'ArrowRight') i = (i + 1) % ids.length; else if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
      else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = ids.length - 1; else return;
      e.preventDefault(); pick(ids[i], true);
    });
    paint(); onPick(cur);
  }

  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('sm'), 300), { once: true });
  // link segnaposto (es. YouTube finche' manca il canale): non portano da nessuna parte
  document.addEventListener('click', e => { const a = e.target.closest('a[aria-disabled="true"][href="#"]'); if (a) e.preventDefault(); });
  window.FC5U = { D, FER, MESI, MESI_L, GG, kickoff, dParts, pad, isPast, short, mapsUrl, ics, ICON, header, marquee, tabs };
})();
