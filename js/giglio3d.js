/* Classifica: giglio ufficiale in 3D nella testata, inclinato.
   Ruota piano con lo scorrimento della sezione e segue un po' il mouse. Fuori schermo non disegna. */
import { loadBadge, stage, fitPixelRatio, loop } from './crest3d.js?v=30';

const box = document.querySelector('.cls-art');
if (box && getComputedStyle(box).display !== 'none') {
  const canvas = box.querySelector('canvas');
  try {
    const { renderer, scene, camera, THREE } = stage(canvas, { exposure: 1.1 });
    const pivot = new THREE.Group(); scene.add(pivot);
    let H = 380, ready = false;
    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      fitPixelRatio(renderer, w, h);
      renderer.setSize(w, h, false); camera.aspect = w / h;
      const share = Math.min(0.84, (w / h) * 0.92 / 0.84); // grande: fino all'84% dell'altezza, largo al massimo il 92% della colonna
      const fitH = H / share;
      camera.position.set(0, 0, fitH / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.updateProjectionMatrix();
    };
    // shader compilati in anticipo, a pagina ferma: il primo disegno non blocca le animazioni delle partite che stanno sopra
    const warm = () => { try { size(); renderer.compile(scene, camera); renderer.render(scene, camera); } catch (_) {} };
    loadBadge('assets/logo/giglio-ufficiale.svg', { giglio: true }).then(({ object, height }) => { H = height; pivot.add(object); size(); ready = true; box.classList.add('ready');
      setTimeout(() => (window.requestIdleCallback || setTimeout)(warm, { timeout: 2000 }), 2200); })
      .catch(() => box.classList.add('no3d'));
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 120); });

    // segue il mouse come lo stemma dell'hero: si orienta verso il cursore, partendo dal proprio centro sullo schermo
    let mx = 0, my = 0, tx = 0, ty = 0, rect = null;
    const measure = () => { rect = canvas.getBoundingClientRect(); };
    addEventListener('scroll', () => { rect = null; }, { passive: true });
    addEventListener('pointermove', e => {
      if (!rect) measure();
      tx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / (innerWidth * 0.5)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / (innerHeight * 0.5)));
    }, { passive: true });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lt = 0, ent = 0; // entrata: il giglio arriva da destra girando su se stesso (la classe «in» la mette home.js)
    new MutationObserver(() => { if (!box.classList.contains('in')) ent = 0; }).observe(box, { attributes: true, attributeFilter: ['class'] });
    loop(box, t => {
      if (!ready) return;
      const dt = Math.min(0.1, t - lt || 0.016); lt = t;
      const k = 1 - Math.exp(-dt * 14); // stessa prontezza dello stemma in home
      mx += (tx - mx) * k; my += (ty - my) * k;
      if (box.classList.contains('in')) ent += (1 - ent) * (1 - Math.exp(-dt * 2.6));
      const spin = reduce ? 0 : (1 - ent) * (1 - ent) * 3.4;
      // posa di base di tre quarti e inclinata (si vede lo spessore), poi il cursore comanda
      pivot.rotation.set(
        0.1 + my * 0.55 + (reduce ? 0 : Math.sin(t * 0.5) * 0.02),
        -0.42 + mx * 1.0 + (reduce ? 0 : Math.sin(t * 0.35) * 0.05) + spin,
        0.2 - mx * 0.08);
      pivot.position.y = reduce ? 0 : Math.sin(t * 0.8) * H * 0.01;
      renderer.render(scene, camera);
    });
  } catch (e) { console.error(e); box.classList.add('no3d'); }
}
