import * as THREE from 'three';

// Weiche, runde Schneeflocke als Canvas-Textur
function makeFlakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Schneefall als Partikelsystem in einem Zylinder über dem Dorf. */
export class Snowfall {
  constructor({ count, radius, height, fallSpeed, size }) {
    this.radius = radius;
    this.height = height;
    this.fallSpeed = fallSpeed;

    const positions = new Float32Array(count * 3);
    this.seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      this.#respawn(positions, i, Math.random() * height);
      this.seeds[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size,
        map: makeFlakeTexture(),
        transparent: true,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    this.points.frustumCulled = false;
  }

  #respawn(arr, i, y) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * this.radius;
    arr[i * 3] = Math.cos(a) * r;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = Math.sin(a) * r;
  }

  update(dt, time) {
    const attr = this.points.geometry.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < this.seeds.length; i++) {
      const seed = this.seeds[i];
      arr[i * 3 + 1] -= this.fallSpeed * (0.7 + 0.6 * ((seed * 13) % 1)) * dt;
      // leichtes Taumeln
      arr[i * 3] += Math.sin(time * 1.3 + seed) * 0.01 * dt;
      arr[i * 3 + 2] += Math.cos(time * 1.1 + seed) * 0.01 * dt;
      if (arr[i * 3 + 1] < 0) this.#respawn(arr, i, this.height);
    }
    attr.needsUpdate = true;
  }
}
