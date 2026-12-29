/* FC5 × Academy: i due loghi in 3D (dagli SVG ufficiali) guidati dallo scorrimento.
   Scendendo si avvicinano fino a incontrarsi al centro sulla ×; risalendo si allontanano (come due mani che si cercano).
   Stemma FC5: stessa medaglia smaltata dell'hero (crest3d.loadBadge). Academy: il suo SVG (un solo colore) estruso in oro. */
import { loadBadge, stage, fitPixelRatio, loop, LOW, mats } from './crest3d.js?v=30';
import * as THREE from 'three';

const sec = document.querySelector('#academy'), head = sec && sec.querySelector('.ac-head');
if (head) {
  try {
    const canvas = document.createElement('canvas'); canvas.className = 'ac-cv'; head.appendChild(canvas);
    const { renderer, scene, camera } = stage(canvas, { exposure: 1.12, aa: true }); // canvas piccolo: bordi lisci anche sui telefoni
    // i due loghi arrivano GIA' COSTRUITI (assets/3d/academy-loghi.*, generati da tools/bake_academy.js): niente calcolo sul
    // telefono, che prima bloccava la pagina per ~1 s mentre si guardavano carte e shop. Se il file manca si costruiscono qui.
    const MATS = mats(false); // stessi materiali lucidi dello stemma anche sul telefono (i modelli sono gia' leggeri)
    const baked = () => Promise.all([fetch('assets/3d/academy-loghi.json?v=4').then(r => { if (!r.ok) throw r.status; return r.json(); }),
      fetch('assets/3d/academy-loghi.bin?v=4').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })]).then(([hdr, buf]) => {
      const out = {};
      for (const lg of hdr.logos) {
        const g = new THREE.Group();
        for (const pt of lg.parts) {
          const geo = new THREE.BufferGeometry();
          // posizioni a 16 bit nel riquadro del logo (riportate in scala dalla mesh), normali a 8 bit, vertici indicizzati
          geo.setAttribute('position', new THREE.BufferAttribute(new Uint16Array(buf, pt.p, pt.v * 3), 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, pt.q, pt.v * 3), 3, true));
          geo.setIndex(new THREE.BufferAttribute(pt.i32 ? new Uint32Array(buf, pt.x, pt.i) : new Uint16Array(buf, pt.x, pt.i), 1));
          const m = new THREE.Mesh(geo, MATS[pt.mat]); m.scale.fromArray(lg.scale); m.position.fromArray(lg.min); g.add(m);
        }
        const w = new THREE.Group(); w.add(g); out[lg.id] = { object: w, height: lg.height };
      }
      return out;
    });
    const live = () => Promise.all([loadBadge('assets/logo/stemma-ufficiale.svg'), import('./academy-build.js?v=3').then(m => m.buildAcademy('assets/logo/academy-sm-ferentino.svg', MATS))]).then(([fc5, academy]) => ({ fc5, academy }));
    const H = 100; // altezza comune dei due loghi (unita' della scena)
    const L = new THREE.Group(), R = new THREE.Group(); scene.add(L, R);
    let ready = 0;
    const fit = (o, h) => { o.object.scale.setScalar(H / h); return o.object; };
    baked().catch(live).then(o => { L.add(fit(o.fc5, o.fc5.height)); R.add(fit(o.academy, o.academy.height)); ready = 2; done(); });
    // pronti: shader compilati subito (la sezione e' ancora sotto lo schermo), cosi' l'arrivo non scatta
    function done() { if (ready === 2) { sec.classList.add('ac3d'); size(); try { renderer.compile(scene, camera); } catch (_) {} } }

    let visW = 300, narrow = false, dirty = 3;
    // sul touch niente oscillazione continua: si ridisegna solo quando i loghi si muovono (lo scorrimento resta fluido)
    const still = matchMedia('(hover: none)').matches;
    const size = () => {
      const w = head.clientWidth, h = head.clientHeight; if (!w || !h) return;
      fitPixelRatio(renderer, w, h); renderer.setSize(w, h, false); camera.aspect = w / h;
      // logo alto fino all'86% della fascia; sui telefoni stretti il limite e' la larghezza (i due loghi + la × devono starci)
      narrow = w < 700; const share = Math.min(0.86, (w / h) * (narrow ? 0.48 : 0.4)); dirty = 3;
      // lunghezza della linea d'oro: poco piu' di meta' dello spazio tra i due stemmi
      if (x) x.style.setProperty('--acw', ((narrow ? 0.42 : 0.5) * share * h).toFixed(0) + 'px');
      const dist = (H / share) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.set(0, 0, dist); camera.updateProjectionMatrix();
      visW = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * camera.aspect;
    };
    addEventListener('resize', size);

    // avanzamento dallo scorrimento, anticipato: parte un terzo di schermo PRIMA che la fascia entri dal basso e i loghi
    // si incontrano quando la fascia e' poco sotto meta' schermo; corsa lunga 0,9 schermi = movimento piu' lento (prima solo quando arrivava in alto)
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const x = sec.querySelector('.ac-lock b');
    let p = 0, cur = 0, mx = 0, tmx = 0;
    const read = () => { const r = head.getBoundingClientRect(); p = Math.min(1, Math.max(0, (innerHeight * 1.35 - r.top) / (innerHeight * 0.9))); };
    addEventListener('scroll', read, { passive: true }); read();
    addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - 0.5; }, { passive: true });
    loop(head, t => {
      if (ready < 2) return;
      if (still && Math.abs(p - cur) < 1e-4 && !dirty) return;
      if (dirty) dirty--;
      cur += (p - cur) * 0.12; mx += (tmx - mx) * 0.08; // inseguimento morbido: niente scatti con la rotella
      const e = ease(cur), far = visW * 0.5 + H * 1.35, near = H * (narrow ? 0.6 : 0.66), d = far + (near - far) * e; // partenza ben fuori dai lati
      L.position.set(-d, 0, 0); R.position.set(d, 0, 0);
      const turn = (1 - e) * 1.05, sway = still ? 0 : Math.sin(t * 0.9) * 0.05, wob = still ? 0 : 1;
      L.rotation.set(0.06 * wob * Math.sin(t * 0.7), turn + 0.12 + mx * 0.5 + sway, 0.08 * (1 - e));
      R.rotation.set(0.06 * wob * Math.sin(t * 0.7 + 1), -turn - 0.12 + mx * 0.5 - sway, -0.08 * (1 - e));
      // al posto della ×: una linea d'oro che si accende dal centro quando gli stemmi si incontrano
      if (x) { const k = Math.min(1, Math.max(0, (e - 0.8) / 0.18)); x.style.opacity = Math.min(1, k * 1.6); x.style.transform = `scaleX(${k * k * (3 - 2 * k)})`; x.classList.toggle('lit', k > 0.98); }
      sec.classList.toggle('in', e > 0.9); // testo e box arrivano quando i loghi si sono incontrati
      renderer.render(scene, camera);
    });
  } catch (err) { console.error(err); sec.classList.add('in', 'done'); }
}
