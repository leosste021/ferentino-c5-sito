/* Logo Academy in 3D costruito come la medaglia FC5 (vedi commento sotto). Usato da tools/bake_academy.js per generare
   assets/3d/academy-loghi.* e da js/academy3d.js solo se quei file mancano. */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

    /* Logo Academy costruito come la medaglia FC5 (non piu' tutto estruso a blocchi):
       - corpo d'oro spesso con il bordo arrotondato = la sagoma esterna piena;
       - smalto bordeaux a filo dentro l'anello;
       - scritte, disegni e anello in oro a BASSO rilievo con un piccolo smusso, come FERENTINO sullo stemma.
       Proporzioni dello stemma FC5 (alto 640: corpo 60+12, rilievo 7+2,5) riportate ai 231 del logo Academy */
export const buildAcademy = (url, M, LOW = false, { seg: SEG = 5, bevelSeg = 0 } = {}) => new Promise((res, rej) => new SVGLoader().load(url, data => {
      const g = new THREE.Group(), seg = LOW ? Math.min(4, SEG) : SEG; // scritte piccole: 6 segmenti per curva bastano (20 = 2,4 milioni di vertici)
      const area = sh => { const b = new THREE.Box2().setFromPoints(sh.getPoints(4)); return (b.max.x - b.min.x) * (b.max.y - b.min.y); };
      let shapes = []; for (const p of data.paths) shapes.push(...SVGLoader.createShapes(p));
      shapes = shapes.filter(sh => area(sh) > 0.4); // via i tracciati degeneri (punti) del file
      const outer = shapes.slice().sort((a, b) => area(b) - area(a))[0];
      const BODY = 21, BT = 4.2, FRONT = BODY + BT;
      g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(outer.getPoints(LOW ? 64 : 320)),
        { depth: BODY, bevelEnabled: true, bevelThickness: BT, bevelSize: 2.4, bevelSegments: LOW ? 6 : 14, curveSegments: 24 }), M.gold));
      const hole = outer.holes.slice().sort((a, b) => area(b) - area(a))[0];
      if (hole) { const pg = new THREE.ExtrudeGeometry(new THREE.Shape(hole.getPoints(LOW ? 64 : 320)), { depth: 1.8, bevelEnabled: false });
        pg.translate(0, 0, FRONT - 1.4); g.add(new THREE.Mesh(pg, M.aEnamel)); }
      // smusso solo se richiesto: a 0,3 unita' su 231 (meno di mezzo pixel a schermo) non si vede ma triplicava i vertici
      // segmenti per curva in base alla grandezza della forma: l'anello e le forme grandi lisce (prima erano spigolose),
      // le scritte piccole leggere (il file resta piccolo)
      const tiers = [[s => area(s) > 2500, Math.max(seg, 48)], [s => area(s) > 200 && area(s) <= 2500, Math.max(seg, 16)], [s => area(s) <= 200, seg]];
      for (const [pick, cs] of tiers) { const sub = shapes.filter(pick); if (!sub.length) continue;
        const rel = new THREE.ExtrudeGeometry(sub, bevelSeg ? { depth: 2.2, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: bevelSeg, curveSegments: cs }
          : { depth: 3, bevelEnabled: false, curveSegments: cs });
        rel.translate(0, 0, FRONT - 0.6); g.add(new THREE.Mesh(rel, M.goldRaised)); }
      g.scale.y = -1;
      const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
      g.position.set(-c.x, -c.y, -c.z); const w = new THREE.Group(); w.add(g); res({ object: w, height: s.y });
}, undefined, rej));
