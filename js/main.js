import * as THREE from 'three';
import { CONFIG } from './config.js';
import { createHouse, createTree, createSleigh, loadModel } from './models.js';
import { Snowfall } from './snow.js';

// ---------- DOM ----------
const overlay = document.getElementById('overlay');
const arButton = document.getElementById('ar-button');
const exitButton = document.getElementById('exit-button');
const hint = document.getElementById('hint');
const message = document.getElementById('message');
const statusEl = document.getElementById('status');
const fallbackButton = document.getElementById('fallback-button');

// ---------- Three.js Grundgerüst ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.01, 50);

scene.add(new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.6));

// ---------- Ring (Reticle) ----------
const reticle = new THREE.Mesh(
  new THREE.RingGeometry(0.07, 0.09, 40).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })
);
reticle.renderOrder = 999;
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

// ---------- Dorf ----------
const village = new THREE.Group();
village.scale.setScalar(CONFIG.sceneScale);
scene.add(village);

const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(0.4, 1, 0.3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
const s = 0.5 * CONFIG.sceneScale;
Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.01, far: 3 * CONFIG.sceneScale });
sun.shadow.bias = -0.0005;
village.add(sun, sun.target);

// Schneebedeckter Untergrund
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 48).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 1 })
);
ground.receiveShadow = true;
village.add(ground);

// Spur der Schlittenbahn
const track = new THREE.Mesh(
  new THREE.RingGeometry(CONFIG.sleigh.radius - 0.02, CONFIG.sleigh.radius + 0.02, 64).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 1 })
);
track.position.y = 0.001;
track.receiveShadow = true;
village.add(track);

let sleigh = null;
const snow = new Snowfall(CONFIG.snow);
village.add(snow.points);

async function buildVillage() {
  const m = CONFIG.models;
  const houses = [
    { x: -0.12, z: 0.06, ry: 0.5 },
    { x: 0.13, z: 0.04, ry: -0.6 },
    { x: 0.0, z: -0.14, ry: 0.05 },
  ];
  for (let i = 0; i < houses.length; i++) {
    const h = await loadModel(m.house, () => createHouse(i));
    h.position.set(houses[i].x, 0, houses[i].z);
    h.rotation.y = houses[i].ry;
    village.add(h);
  }

  const trees = [
    [0.0, 0.14, 1.1], [-0.2, -0.1, 1.2], [0.2, -0.12, 1.0], [-0.06, -0.03, 0.7],
    [0.07, -0.02, 0.8], [-0.24, 0.12, 0.9], [0.23, 0.17, 1.15], [-0.12, -0.24, 0.85],
    [0.12, -0.25, 0.95], [0.27, -0.01, 0.7],
  ];
  for (const [x, z, size] of trees) {
    const t = await loadModel(m.tree, () => createTree(size));
    t.position.set(x, 0, z);
    t.rotation.y = Math.random() * Math.PI * 2;
    village.add(t);
  }

  sleigh = await loadModel(m.sleigh, createSleigh);
  village.add(sleigh);
}
buildVillage();

// ---------- Animation ----------
const clock = new THREE.Clock();
let sleighAngle = 0;

function animate(dt, time) {
  if (sleigh) {
    const { radius, height, speed, bobAmplitude } = CONFIG.sleigh;
    sleighAngle += speed * dt;
    sleigh.position.set(
      Math.cos(sleighAngle) * radius,
      height + Math.abs(Math.sin(time * 8)) * bobAmplitude,
      Math.sin(sleighAngle) * radius
    );
    // Fahrtrichtung = Tangente; Modell blickt nach +Z
    sleigh.rotation.y = -sleighAngle;
  }
  snow.update(dt, time);
}

// ---------- Vorschau ohne AR (Desktop / nicht unterstützt) ----------
let previewMode = true;
function updatePreviewCamera(time) {
  // im Hochformat weiter weg, damit das ganze Dorf ins Bild passt
  const r = Math.max(1, 0.85 / camera.aspect) * CONFIG.sceneScale;
  camera.position.set(Math.sin(time * 0.15) * r, 0.55 * r, Math.cos(time * 0.15) * r);
  camera.lookAt(0, 0.3 * CONFIG.sceneScale, 0); // Dorf im unteren Bildbereich
}

// ---------- WebXR / Hit-Test ----------
let hitTestSource = null;
let hitTestRequested = false;
let hitTestError = null;
let placed = false;
let arStartTime = 0;
let everHit = false;
let lastStatus = '';

function setStatus(text) {
  if (text !== lastStatus) { statusEl.textContent = text; lastStatus = text; }
}

async function requestHitTest(session) {
  try {
    const viewerSpace = await session.requestReferenceSpace('viewer');
    try {
      // Flächen + Feature-Punkte: liefert schneller Treffer, auch auf wenig strukturierten Flächen
      hitTestSource = await session.requestHitTestSource({ space: viewerSpace, entityTypes: ['plane', 'point'] });
    } catch {
      hitTestSource = await session.requestHitTestSource({ space: viewerSpace });
    }
  } catch (err) {
    hitTestError = err.message || String(err);
    console.error('Hit-Test nicht verfügbar', err);
  }
}

function onXRFrame(frame, time) {
  const session = renderer.xr.getSession();
  const refSpace = renderer.xr.getReferenceSpace();
  if (!hitTestRequested) {
    hitTestRequested = true;
    requestHitTest(session);
  }

  const viewerPose = refSpace ? frame.getViewerPose(refSpace) : null;
  if (!viewerPose) {
    reticle.visible = false;
    setStatus('Tracking startet … Handy langsam hin und her bewegen.');
    return;
  }
  if (hitTestError) { setStatus(`Hit-Test-Fehler: ${hitTestError}`); return; }
  if (!hitTestSource) { setStatus('Hit-Test wird vorbereitet …'); return; }

  const results = frame.getHitTestResults(hitTestSource);
  const pose = results.length > 0 ? results[0].getPose(refSpace) : null;
  if (pose) {
    reticle.visible = true;
    everHit = true;
    reticle.matrix.fromArray(pose.transform.matrix);
    reticle.material.opacity = 0.65 + 0.3 * Math.sin(time * 4);
    setStatus('Fläche erkannt ✓');
  } else {
    reticle.visible = false;
    setStatus(viewerPose.emulatedPosition
      ? 'Tracking eingeschränkt – mehr Licht, Handy langsam bewegen.'
      : 'Suche Fläche … Kamera schräg auf Tisch/Boden richten.');
  }

  // Ausweg, falls nach einigen Sekunden noch keine Fläche gefunden wurde
  if (!everHit && !placed && time - arStartTime > 8) fallbackButton.hidden = false;
}

function placeVillage(position) {
  village.position.copy(position);
  // Dorf so drehen, dass die Haustüren zur Kamera zeigen
  const camPos = new THREE.Vector3();
  renderer.xr.getCamera().getWorldPosition(camPos);
  village.rotation.y = Math.atan2(camPos.x - position.x, camPos.z - position.z);
  village.visible = true;
  placed = true;
  fallbackButton.hidden = true;
  hint.textContent = 'Erneut tippen, um das Dorf zu versetzen.';
}

function onSelect() {
  if (!reticle.visible) return;
  placeVillage(new THREE.Vector3().setFromMatrixPosition(reticle.matrix));
}

// Ohne erkannte Fläche: ca. 1 m vor die Kamera, etwas unterhalb der Augenhöhe
function placeWithoutSurface() {
  const cam = renderer.xr.getCamera();
  const pos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  cam.getWorldPosition(pos);
  cam.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
  dir.normalize();
  placeVillage(pos.addScaledVector(dir, 1.0).add(new THREE.Vector3(0, -0.6, 0)));
}

async function startAR() {
  try {
    const session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay'],
      domOverlay: { root: overlay },
    });
    previewMode = false;
    placed = false;
    everHit = false;
    hitTestError = null;
    village.visible = false;
    village.position.set(0, 0, 0);
    village.rotation.set(0, 0, 0);

    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    arStartTime = clock.elapsedTime;

    document.body.classList.add('ar-active');
    hint.textContent = 'Kamera auf Tisch oder Boden richten, bis der Ring erscheint – dann antippen.';
    hint.hidden = false;
    statusEl.hidden = false;
    exitButton.hidden = false;

    session.addEventListener('select', onSelect);
    session.addEventListener('end', onSessionEnd);
  } catch (err) {
    console.error(err);
    previewMode = true;
    village.visible = true;
    showMessage(`AR konnte nicht gestartet werden: ${err.message || err}`);
  }
}

function onSessionEnd() {
  hitTestSource?.cancel?.();
  hitTestSource = null;
  hitTestRequested = false;
  reticle.visible = false;
  previewMode = true;
  village.visible = true;
  village.position.set(0, 0, 0);
  village.rotation.set(0, 0, 0);
  document.body.classList.remove('ar-active');
  hint.hidden = true;
  statusEl.hidden = true;
  fallbackButton.hidden = true;
  exitButton.hidden = true;
  lastStatus = '';
}

// Tipp auf den Beenden-Button soll kein „select" (Platzieren) auslösen
for (const btn of [exitButton, fallbackButton]) {
  btn.addEventListener('beforexrselect', (e) => e.preventDefault());
}
fallbackButton.addEventListener('click', placeWithoutSurface);
exitButton.addEventListener('click', () => renderer.xr.getSession()?.end());
arButton.addEventListener('click', startAR);

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
}

async function checkSupport() {
  if (!window.isSecureContext) {
    arButton.textContent = 'AR nicht verfügbar';
    showMessage('WebXR benötigt HTTPS. Bitte die Seite über https:// (z. B. GitHub Pages) öffnen.');
    return;
  }
  if (!('xr' in navigator)) {
    arButton.textContent = 'AR nicht unterstützt';
    showMessage('Dieser Browser unterstützt kein WebXR. Bitte Chrome auf einem ARCore-fähigen Android-Gerät verwenden. Unten siehst du eine Vorschau des Dorfes.');
    return;
  }
  try {
    const supported = await navigator.xr.isSessionSupported('immersive-ar');
    if (supported) {
      arButton.disabled = false;
      arButton.textContent = 'AR starten';
    } else {
      arButton.textContent = 'AR nicht unterstützt';
      showMessage('WebXR-AR (immersive-ar) wird auf diesem Gerät nicht unterstützt. Benötigt wird Chrome auf Android mit „Google Play-Dienste für AR" (ARCore). Unten siehst du eine Vorschau des Dorfes.');
    }
  } catch (err) {
    arButton.textContent = 'AR nicht unterstützt';
    showMessage(`AR-Prüfung fehlgeschlagen: ${err.message || err}`);
  }
}
checkSupport();

// ---------- Render-Loop ----------
renderer.setAnimationLoop((timestamp, frame) => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;
  if (frame) onXRFrame(frame, time);
  if (previewMode) updatePreviewCamera(time);
  if (previewMode || placed) animate(dt, time);
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
