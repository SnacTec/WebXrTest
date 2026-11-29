// Modelle: Platzhalter aus Grundformen + optionales Laden von GLB-Dateien.
//
// Konventionen für alle Modelle (auch für GLB-Ersatz):
//  - Einheit: Meter, Ursprung unten mittig (steht auf y = 0)
//  - Vorderseite / Fahrtrichtung zeigt nach +Z
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

// ---------- Materialien ----------
const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...extra });

const M = {
  snow: mat(0xffffff, { roughness: 0.95 }),
  wallA: mat(0xc0763f),
  wallB: mat(0xe9d8a6),
  wallC: mat(0x8d5a97),
  roof: mat(0x7f1d1d),
  wood: mat(0x5b3a1e),
  window: mat(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0.9 }),
  pine: mat(0x1f5f3a),
  red: mat(0xc1121f, { roughness: 0.5 }),
  gold: mat(0xd4af37, { roughness: 0.3, metalness: 0.7 }),
  skin: mat(0xf1c27d),
  white: mat(0xf8fafc),
  brown: mat(0x7a4b2a),
  black: mat(0x111111),
  sack: mat(0x8b6b3d),
  nose: mat(0xff2020, { emissive: 0xff0000, emissiveIntensity: 0.8 }),
};

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------- Platzhalter ----------
export function createHouse(variant = 0) {
  const walls = [M.wallA, M.wallB, M.wallC][variant % 3];
  const g = new THREE.Group();
  const w = 0.12, h = 0.08, d = 0.1;

  g.add(mesh(new THREE.BoxGeometry(w, h, d), walls, 0, h / 2, 0));

  // Satteldach: dreiseitiges Prisma, Achse entlang X, Spitze nach oben
  const prism = (r, len) => {
    const geo = new THREE.CylinderGeometry(r, r, len, 3, 1);
    geo.rotateZ(Math.PI / 2);
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  const roof = mesh(prism(0.075, w + 0.02), M.roof, 0, h + 0.0375, 0);
  roof.scale.z = 0.85;
  g.add(roof);

  // Schneedecke auf dem oberen Teil des Dachs
  const snowCap = mesh(prism(0.06, w + 0.026), M.snow, 0, h + 0.058, 0);
  snowCap.scale.z = 0.85;
  g.add(snowCap);

  // Tür und Fenster (vorne, +Z)
  g.add(mesh(new THREE.BoxGeometry(0.026, 0.045, 0.004), M.wood, 0, 0.0225, d / 2 + 0.001));
  g.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 0.004), M.window, -0.038, 0.048, d / 2 + 0.001));
  g.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 0.004), M.window, 0.038, 0.048, d / 2 + 0.001));

  // Schornstein
  g.add(mesh(new THREE.BoxGeometry(0.016, 0.04, 0.016), M.wood, 0.03, h + 0.06, -0.02));
  return g;
}

export function createTree(size = 1) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.03, 8), M.wood, 0, 0.015, 0));
  const layers = [
    { r: 0.05, h: 0.07, y: 0.06 },
    { r: 0.04, h: 0.06, y: 0.1 },
    { r: 0.028, h: 0.05, y: 0.135 },
  ];
  for (const l of layers) {
    g.add(mesh(new THREE.ConeGeometry(l.r, l.h, 10), M.pine, 0, l.y, 0));
    // etwas Schnee auf jeder Etage
    const s = mesh(new THREE.ConeGeometry(l.r * 0.55, l.h * 0.35, 10), M.snow, 0, l.y + l.h * 0.33, 0);
    g.add(s);
  }
  g.scale.setScalar(size);
  return g;
}

function createReindeer() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.022, 0.022, 0.05), M.brown, 0, 0.04, 0));
  // Beine
  for (const [x, z] of [[-0.007, 0.018], [0.007, 0.018], [-0.007, -0.018], [0.007, -0.018]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), M.brown, x, 0.015, z));
  }
  // Hals + Kopf
  const neck = mesh(new THREE.BoxGeometry(0.012, 0.025, 0.012), M.brown, 0, 0.058, 0.025);
  neck.rotation.x = 0.4;
  g.add(neck);
  g.add(mesh(new THREE.BoxGeometry(0.016, 0.016, 0.024), M.brown, 0, 0.07, 0.035));
  g.add(mesh(new THREE.SphereGeometry(0.004, 8, 8), M.nose, 0, 0.07, 0.048));
  // Geweih
  for (const x of [-0.006, 0.006]) {
    const a = mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.02, 4), M.wood, x, 0.085, 0.03);
    a.rotation.z = x > 0 ? -0.5 : 0.5;
    g.add(a);
  }
  return g;
}

export function createSleigh() {
  const root = new THREE.Group();
  const sleigh = new THREE.Group();
  root.add(sleigh);

  // Kufen
  for (const x of [-0.022, 0.022]) {
    sleigh.add(mesh(new THREE.BoxGeometry(0.004, 0.004, 0.09), M.gold, x, 0.004, 0));
    const tip = mesh(new THREE.TorusGeometry(0.012, 0.002, 6, 12, Math.PI), M.gold, x, 0.016, 0.045);
    tip.rotation.y = Math.PI / 2;
    sleigh.add(tip);
    for (const z of [-0.025, 0.025]) {
      sleigh.add(mesh(new THREE.BoxGeometry(0.003, 0.014, 0.003), M.gold, x, 0.012, z));
    }
  }
  // Wagenkasten
  sleigh.add(mesh(new THREE.BoxGeometry(0.05, 0.025, 0.08), M.red, 0, 0.03, 0));
  sleigh.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.01), M.red, 0, 0.05, -0.035)); // Lehne

  // Weihnachtsmann
  sleigh.add(mesh(new THREE.SphereGeometry(0.016, 12, 12), M.red, 0, 0.06, -0.012));
  sleigh.add(mesh(new THREE.SphereGeometry(0.009, 12, 12), M.skin, 0, 0.083, -0.01));
  sleigh.add(mesh(new THREE.SphereGeometry(0.008, 12, 12), M.white, 0, 0.079, -0.004)); // Bart
  sleigh.add(mesh(new THREE.ConeGeometry(0.009, 0.018, 12), M.red, 0, 0.098, -0.011));
  sleigh.add(mesh(new THREE.SphereGeometry(0.003, 8, 8), M.white, 0, 0.108, -0.011));

  // Geschenkesack
  sleigh.add(mesh(new THREE.SphereGeometry(0.013, 10, 10), M.sack, 0, 0.055, -0.028));

  // Rentiere vor dem Schlitten (+Z)
  const deer1 = createReindeer();
  deer1.position.set(0, 0, 0.1);
  const deer2 = createReindeer();
  deer2.position.set(0, 0, 0.165);
  root.add(deer1, deer2);

  // Zügel
  const rein = mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.14, 4), M.black, 0, 0.055, 0.1);
  rein.rotation.x = Math.PI / 2;
  root.add(rein);

  return root;
}

// ---------- GLB-Ersatz ----------
/**
 * Lädt ein GLB, falls in der Config definiert, sonst Platzhalter.
 * @param {object|null} def  { url, scale, rotationY, offsetY }
 * @param {() => THREE.Object3D} fallback
 * @returns {Promise<THREE.Object3D>}
 */
export async function loadModel(def, fallback) {
  if (!def || !def.url) return fallback();
  try {
    const gltf = await loader.loadAsync(def.url);
    const obj = gltf.scene;
    obj.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    const wrapper = new THREE.Group();
    obj.scale.setScalar(def.scale ?? 1);
    obj.rotation.y = def.rotationY ?? 0;
    obj.position.y = def.offsetY ?? 0;
    wrapper.add(obj);
    return wrapper;
  } catch (err) {
    console.warn(`GLB „${def.url}" konnte nicht geladen werden – nutze Platzhalter.`, err);
    return fallback();
  }
}
