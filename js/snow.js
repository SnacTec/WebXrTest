import * as THREE from 'three';

// Weiche, runde Schneeflocke als Canvas-Textur
function makeFlakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Schneefall als Partikelsystem in einem Zylinder (Ursprung = Boden, Mitte).
 * Flocken direkt vor der Kamera werden ausgeblendet und in der Größe begrenzt.
 */
export class Snowfall {
  constructor({ count, radius, height, fallSpeed, sway, size, maxPixelSize }) {
    Object.assign(this, { count, radius, height, fallSpeed, sway });

    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    this.speeds = new Float32Array(count);
    this.seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      this.#respawn(positions, i, Math.random() * height);
      sizes[i] = 0.6 + Math.random() * 0.8;
      this.speeds[i] = fallSpeed * (0.7 + Math.random() * 0.6);
      this.seeds[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size,
      map: makeFlakeTexture(),
      transparent: true,
      depthWrite: false,
      sizeAttenuation: true,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute float aSize;\nvarying float vFade;\n' + shader.vertexShader
        .replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;')
        .replace('#include <fog_vertex>', `#include <fog_vertex>
          gl_PointSize = min(gl_PointSize, ${maxPixelSize.toFixed(1)});
          vFade = smoothstep(0.15, 0.6, -mvPosition.z);`);
      shader.fragmentShader = 'varying float vFade;\n' + shader.fragmentShader
        .replace('#include <fog_fragment>', '#include <fog_fragment>\n  gl_FragColor.a *= vFade;');
    };

    this.points = new THREE.Points(geo, material);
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
    const sway = this.sway * dt;
    for (let i = 0; i < this.count; i++) {
      const seed = this.seeds[i];
      arr[i * 3 + 1] -= this.speeds[i] * dt;
      arr[i * 3] += Math.sin(time * 0.9 + seed) * sway;
      arr[i * 3 + 2] += Math.cos(time * 0.7 + seed * 1.7) * sway;
      if (arr[i * 3 + 1] < 0) this.#respawn(arr, i, this.height);
    }
    attr.needsUpdate = true;
  }
}
