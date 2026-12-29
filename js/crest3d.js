/* Stemma e giglio del Ferentino C5 in 3D dal VETTORIALE UFFICIALE
   (Drive Clients/Ferentino C5/Brand ID/Logo/Stemma Ferentino C5.pdf -> assets/logo/stemma-ufficiale.svg).
   Ogni tracciato ha un data-role: la medaglia si costruisce come un distintivo smaltato vero:
   - corpo in oro spesso con bordo arrotondato;
   - smalti (campo, righe, interni del giglio) a filo della superficie che li contiene, lucidi;
   - lettere, giglio e pillola C5 in oro in rilievo con un piccolo smusso. */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// smalti scuriti rispetto al logo (#300e15, #571020): sotto le luci da medaglia rendono i colori giusti
const GOLD = 0xc9ad64, DARK = 0x24060c, BORD = 0x4c0916;

export function mats(low = LOW) {
  // sui dispositivi deboli materiale standard (senza strato lucido): costa circa la meta'
  const M = (base, extra) => low ? new THREE.MeshStandardMaterial(base) : new THREE.MeshPhysicalMaterial({ ...base, ...extra });
  const enamel = (color, k) => M(
    { color, metalness: 0, roughness: 0.5, envMapIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -4 * k },
    { specularIntensity: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.2 });
  const out = {
    gold: M({ color: GOLD, metalness: 1, roughness: 0.24 }, { clearcoat: 0.3, clearcoatRoughness: 0.2 }),
    goldRaised: M({ color: 0xd4b871, metalness: 1, roughness: 0.18 }, { clearcoat: 0.4, clearcoatRoughness: 0.15 }),
    dark: enamel(DARK, 1), bord: enamel(BORD, 2), inner: enamel(DARK, 3), pillTxt: enamel(BORD, 3),
    // smalto del logo Academy: come quello dello stemma ma senza spinta in avanti (sta sotto i rilievi d'oro)
    aEnamel: M({ color: BORD, metalness: 0, roughness: 0.5, envMapIntensity: 0.18 }, { specularIntensity: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.2 }),
  };
  // il nome serve a js/academy3d.js per riassegnare i materiali ai modelli gia' pronti (assets/3d/)
  for (const k in out) out[k].name = k;
  return out;
}

/* spessori (unita' del PDF: lo stemma e' alto ~640) */
const BODY = { depth: 60, bt: 12, bs: 7 };
const FRONT = BODY.depth + BODY.bt;                 // 72: faccia dell'oro
const RAISE = { z: FRONT - 2, depth: 7, bt: 2.5 };  // rilievi: cima a 79.5
const TOP = RAISE.z + RAISE.depth + RAISE.bt;

const ROLES = {
  base:            { mat: 'gold', z: 0, depth: BODY.depth, bevel: { bevelThickness: BODY.bt, bevelSize: BODY.bs, bevelSegments: 12 } },
  smalto:          { mat: 'dark', z: FRONT - 4, depth: 4.4 },
  riga:            { mat: 'bord', z: FRONT - 4, depth: 4.8 },
  lettera:         { mat: 'goldRaised', z: RAISE.z, depth: RAISE.depth, bevel: { bevelThickness: RAISE.bt, bevelSize: 1.6, bevelOffset: -1.6, bevelSegments: 3 } },
  giglio:          { mat: 'goldRaised', z: RAISE.z, depth: RAISE.depth, bevel: { bevelThickness: RAISE.bt, bevelSize: 1.6, bevelOffset: -1.6, bevelSegments: 3 } },
  pillola:         { mat: 'goldRaised', z: RAISE.z, depth: RAISE.depth, bevel: { bevelThickness: RAISE.bt, bevelSize: 1.6, bevelOffset: -1.6, bevelSegments: 3 } },
  'giglio-interno':{ mat: 'inner', z: TOP - 5, depth: 5.3 },
  'pillola-testo': { mat: 'pillTxt', z: TOP - 5, depth: 5.3 },
};
/* giglio da solo (classifica): il giglio diventa il corpo spesso, gli interni smalto a filo */
const ROLES_GIGLIO = {
  giglio:          { mat: 'gold', z: 0, depth: 46, bevel: { bevelThickness: 10, bevelSize: 5, bevelSegments: 10 } },
  'giglio-interno':{ mat: 'inner', z: 52, depth: 4.4 },
};

export function loadBadge(url, { giglio = false } = {}) {
  const roles = giglio ? ROLES_GIGLIO : ROLES, M = mats();
  return new Promise((resolve, reject) => new SVGLoader().load(url, data => {
    const group = new THREE.Group();
    for (const path of data.paths) {
      const role = path.userData.node && path.userData.node.getAttribute('data-role');
      const cfg = roles[role]; if (!cfg) continue;
      const geo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(path), {
        depth: cfg.depth, curveSegments: LOW ? 14 : 28, bevelEnabled: !!cfg.bevel, ...(cfg.bevel || {}),
      });
      geo.translate(0, 0, cfg.z);
      group.add(new THREE.Mesh(geo, M[cfg.mat]));
    }
    // SVG ha la y verso il basso: si ribalta e si centra; la size torna l'altezza reale
    group.scale.y = -1;
    const box = new THREE.Box3().setFromObject(group), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    group.position.set(-c.x, -c.y, -c.z);
    const wrap = new THREE.Group(); wrap.add(group);
    resolve({ object: wrap, height: s.y, width: s.x });
  }, undefined, reject));
}

/* renderer + scena con luci da medaglia; ritorna { renderer, scene, camera } */
/* dispositivi deboli (pochi core / poca memoria / risparmio dati): meno pixel e 30 fotogrammi al secondo */
export const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || !!(navigator.connection && navigator.connection.saveData);

/* densita' dei pixel con un tetto sul totale: su schermi grandi e Retina il canvas non deve superare ~2,2 milioni di pixel */
export function fitPixelRatio(renderer, w, h) {
  const budget = LOW ? 1.0e6 : 2.2e6;
  // canvas piccoli (es. i loghi dell'Academy sul telefono): densita' piena dello schermo, se no si vedono sgranati
  const cap = w * h < 2.5e5 ? 3 : (LOW ? 1.5 : 2);
  renderer.setPixelRatio(Math.max(1, Math.min(devicePixelRatio, cap, Math.sqrt(budget / Math.max(1, w * h)))));
}

/* ciclo di disegno che si ferma fuori schermo e, sui dispositivi deboli, disegna a 30 fps */
export function loop(target, draw) {
  let visible = false, last = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(target);
  document.addEventListener('visibilitychange', () => { if (document.hidden) visible = false; });
  const step = LOW ? 1000 / 30 : 0;
  (function f(t) {
    requestAnimationFrame(f);
    if (!visible || document.hidden || t - last < step) return;
    last = t; draw(t / 1000);
  })(0);
}

export function stage(canvas, { exposure = 1.05, aa = !LOW } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: aa, alpha: true, powerPreference: LOW ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 1.1;
  // luce chiave calda dall'alto a sinistra, controluce oro ai lati (disegnano lo spessore), riempimento freddo dal basso
  const add = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  add(0xfff1d6, 1.7, -500, 700, 900);
  add(0xe3cb8a, 3.0, 800, 150, -400);
  add(0xc8ad64, 1.5, -800, -100, -300);
  add(0x9fb4ff, 0.3, 0, -600, 400);
  scene.add(new THREE.AmbientLight(0x3a1018, 0.5));
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 20000);
  return { renderer, scene, camera, THREE };
}
