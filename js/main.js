import * as THREE from 'three';
import { CONFIG } from './config.js';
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
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 50);

// ---------- Ring (Reticle) ----------
const reticle = new THREE.Mesh(
  new THREE.RingGeometry(0.07, 0.09, 40).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })
);
reticle.renderOrder = 999;
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

// ---------- Schnee ----------
// Ursprung der Gruppe = Boden direkt unter dir; der Schnee fällt aus 4 m Höhe.
const snowArea = new THREE.Group();
const snow = new Snowfall(CONFIG.snow);
snowArea.add(snow.points);
scene.add(snowArea);

// ---------- Vorschau ohne AR (Desktop / nicht unterstützt) ----------
let previewMode = true;
function updatePreviewCamera(time) {
  // Wie ein Mensch im Zimmer: Augenhöhe 1,6 m, langsam umsehen
  camera.position.set(0, 1.6, 0);
  camera.rotation.set(0.15, time * 0.1, 0, 'YXZ');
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

  // Nach dem Start wird der Ring nicht mehr gebraucht
  if (placed) { reticle.visible = false; return; }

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
    setStatus('Boden erkannt ✓ – antippen');
  } else {
    reticle.visible = false;
    setStatus(viewerPose.emulatedPosition
      ? 'Tracking eingeschränkt – mehr Licht, Handy langsam bewegen.'
      : 'Suche Boden … Kamera schräg auf den Boden richten.');
  }

  if (!everHit && time - arStartTime > 8) fallbackButton.hidden = false;
}

/** Schneebereich um die aktuelle Position herum auf Bodenhöhe floorY starten. */
function startSnow(floorY) {
  const camPos = new THREE.Vector3();
  renderer.xr.getCamera().getWorldPosition(camPos);
  snowArea.position.set(camPos.x, floorY, camPos.z);
  snowArea.visible = true;
  placed = true;
  reticle.visible = false;
  fallbackButton.hidden = true;
  statusEl.hidden = true;
  hint.hidden = true;
}

function onSelect() {
  if (placed || !reticle.visible) return;
  startSnow(new THREE.Vector3().setFromMatrixPosition(reticle.matrix).y);
}

function placeWithoutSurface() {
  const camPos = new THREE.Vector3();
  renderer.xr.getCamera().getWorldPosition(camPos);
  startSnow(camPos.y - CONFIG.fallbackFloorBelowCamera);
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
    snowArea.visible = false;
    snowArea.position.set(0, 0, 0);

    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    arStartTime = clock.elapsedTime;

    document.body.classList.add('ar-active');
    hint.textContent = 'Kamera auf den Boden richten, bis der Ring erscheint – dann antippen.';
    hint.hidden = false;
    statusEl.hidden = false;
    exitButton.hidden = false;

    session.addEventListener('select', onSelect);
    session.addEventListener('end', onSessionEnd);
  } catch (err) {
    console.error(err);
    previewMode = true;
    snowArea.visible = true;
    showMessage(`AR konnte nicht gestartet werden: ${err.message || err}`);
  }
}

function onSessionEnd() {
  hitTestSource?.cancel?.();
  hitTestSource = null;
  hitTestRequested = false;
  reticle.visible = false;
  previewMode = true;
  placed = false;
  snowArea.visible = true;
  snowArea.position.set(0, 0, 0);
  document.body.classList.remove('ar-active');
  hint.hidden = true;
  statusEl.hidden = true;
  fallbackButton.hidden = true;
  exitButton.hidden = true;
  lastStatus = '';
}

// Tipps auf Buttons sollen kein „select" auslösen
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
    showMessage('Dieser Browser unterstützt kein WebXR. Bitte Chrome auf einem ARCore-fähigen Android-Gerät verwenden. Im Hintergrund siehst du eine Vorschau.');
    return;
  }
  try {
    const supported = await navigator.xr.isSessionSupported('immersive-ar');
    if (supported) {
      arButton.disabled = false;
      arButton.textContent = 'AR starten';
    } else {
      arButton.textContent = 'AR nicht unterstützt';
      showMessage('WebXR-AR (immersive-ar) wird auf diesem Gerät nicht unterstützt. Benötigt wird Chrome auf Android mit „Google Play-Dienste für AR" (ARCore). Im Hintergrund siehst du eine Vorschau.');
    }
  } catch (err) {
    arButton.textContent = 'AR nicht unterstützt';
    showMessage(`AR-Prüfung fehlgeschlagen: ${err.message || err}`);
  }
}
checkSupport();

// ---------- Render-Loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop((timestamp, frame) => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;
  if (frame) onXRFrame(frame, time);
  if (previewMode) updatePreviewCamera(time);
  if (previewMode || placed) snow.update(dt, time);
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
