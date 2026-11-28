import * as THREE from 'three';

const COLOR_ZONES = [
  new THREE.Color('#22d3ee'), // cyan — start of the journey
  new THREE.Color('#a78bfa'), // violet — mid
  new THREE.Color('#fbbf24'), // warm — destination
];

function zoneColor(progress, out) {
  // piecewise lerp across the three zone colors
  if (progress <= 0.5) {
    out.copy(COLOR_ZONES[0]).lerp(COLOR_ZONES[1], progress * 2);
  } else {
    out.copy(COLOR_ZONES[1]).lerp(COLOR_ZONES[2], (progress - 0.5) * 2);
  }
  return out;
}

export class Constellation {
  constructor(canvas) {
    this.canvas = canvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile = window.matchMedia('(max-width: 760px)').matches;

    this.count = this.isMobile ? 90 : 220;
    // particle field stretches along the whole flight route (z +30 … -290)
    this.bounds = new THREE.Vector3(40, 24, 160);
    this.zCenter = -130;
    this.linkDistance = this.isMobile ? 8 : 7;

    this.scrollProgress = 0;
    this.routeT = 0;
    this.solar = null;
    this.scrollVelocity = 0; // damped, fed from main.js
    this.mouse = new THREE.Vector2(99, 99); // offscreen until first move
    this.mouseWorld = new THREE.Vector3(999, 999, 0);
    this.targetTilt = new THREE.Vector2(0, 0);
    this.tilt = new THREE.Vector2(0, 0);
    this.color = new THREE.Color('#22d3ee');
    this.running = false;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0e1a, 0.01);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 0, 26);

    this._buildParticles();
    this._buildLines();
    this._buildStarfield();
    this._bindEvents();
  }

  _buildParticles() {
    const positions = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    const { x: bx, y: by, z: bz } = this.bounds;

    for (let i = 0; i < this.count; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * bx;
      positions[i * 3 + 1] = (Math.random() * 2 - 1) * by;
      positions[i * 3 + 2] = this.zCenter + (Math.random() * 2 - 1) * bz;
      this.velocities[i * 3] = (Math.random() * 2 - 1) * 0.012;
      this.velocities[i * 3 + 1] = (Math.random() * 2 - 1) * 0.012;
      this.velocities[i * 3 + 2] = (Math.random() * 2 - 1) * 0.006;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.pointsMaterial = new THREE.PointsMaterial({
      color: this.color,
      size: this.isMobile ? 0.16 : 0.14,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(geo, this.pointsMaterial);
    this.scene.add(this.points);
  }

  _buildLines() {
    // worst-case pair buffer, capped
    this.maxLinks = this.isMobile ? 220 : 600;
    const linePositions = new Float32Array(this.maxLinks * 2 * 3);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    geo.setDrawRange(0, 0);

    this.lineMaterial = new THREE.LineBasicMaterial({
      color: this.color,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.lines = new THREE.LineSegments(geo, this.lineMaterial);
    this.scene.add(this.lines);
  }

  _buildStarfield() {
    // distant static stars — always in view regardless of camera dolly,
    // so the sky never goes empty deep into the page
    const starCount = this.isMobile ? 260 : 650;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * 130;
      positions[i * 3 + 1] = (Math.random() * 2 - 1) * 80;
      positions[i * 3 + 2] = 30 - Math.random() * 360;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.starMaterial = new THREE.PointsMaterial({
      color: 0xbcd2ff,
      size: 0.22,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });

    this.starfield = new THREE.Points(geo, this.starMaterial);
    this.scene.add(this.starfield);
  }

  _bindEvents() {
    this._onMouseMove = (e) => {
      this.mouse.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      this.targetTilt.set(this.mouse.x * 0.06, this.mouse.y * 0.04);
      // project the mouse a fixed distance into the scene for the repulsor
      const vec = new THREE.Vector3(this.mouse.x, this.mouse.y, 0.5).unproject(this.camera);
      const dir = vec.sub(this.camera.position).normalize();
      this.mouseWorld.copy(this.camera.position).add(dir.multiplyScalar(22));
    };
    window.addEventListener('mousemove', this._onMouseMove, { passive: true });

    this._onVisibility = () => {
      if (document.hidden) this.running = false;
      else if (!this.running) { this.running = true; this._loop(); }
    };
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  setScrollProgress(p) { this.scrollProgress = p; }
  setScrollVelocity(v) { this.scrollVelocity = v; }
  setRouteT(t) { this.routeT = t; }
  setSolar(solar) {
    this.solar = solar;
    // park the camera at the first stop so there's no swoop on load
    solar.updateCamera(this.camera, 0, this.tilt, true);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._loop();
  }

  _loop = () => {
    if (!this.running) return;
    requestAnimationFrame(this._loop);
    this._update();
    this.renderer.render(this.scene, this.camera);
  };

  _update() {
    const positions = this.points.geometry.attributes.position.array;
    const { x: bx, y: by, z: bz } = this.bounds;
    const speedBoost = this.reducedMotion ? 0 : 1 + Math.min(Math.abs(this.scrollVelocity) * 0.9, 2.5);

    if (!this.reducedMotion) {
      for (let i = 0; i < this.count; i++) {
        const ix = i * 3;
        positions[ix] += this.velocities[ix] * speedBoost;
        positions[ix + 1] += this.velocities[ix + 1] * speedBoost;
        positions[ix + 2] += this.velocities[ix + 2] * speedBoost;

        // mouse repulsor — gentle inverse falloff
        const dx = positions[ix] - this.mouseWorld.x;
        const dy = positions[ix + 1] - this.mouseWorld.y;
        const dsq = dx * dx + dy * dy;
        if (dsq < 25 && dsq > 0.01) {
          const f = (1 - dsq / 25) * 0.05;
          const d = Math.sqrt(dsq);
          positions[ix] += (dx / d) * f;
          positions[ix + 1] += (dy / d) * f;
        }

        // wrap within bounds (z is centred on the flight route)
        if (positions[ix] > bx) positions[ix] = -bx;
        else if (positions[ix] < -bx) positions[ix] = bx;
        if (positions[ix + 1] > by) positions[ix + 1] = -by;
        else if (positions[ix + 1] < -by) positions[ix + 1] = by;
        if (positions[ix + 2] > this.zCenter + bz) positions[ix + 2] = this.zCenter - bz;
        else if (positions[ix + 2] < this.zCenter - bz) positions[ix + 2] = this.zCenter + bz;
      }
      this.points.geometry.attributes.position.needsUpdate = true;
    }

    this._updateLines(positions);
    this._updateColors();
    this._updateCamera();
    if (this.solar && !this.reducedMotion) this.solar.update(performance.now() / 1000);

    // decay scroll velocity
    this.scrollVelocity *= 0.92;
  }

  _updateLines(positions) {
    const linePositions = this.lines.geometry.attributes.position.array;
    const maxDistSq = this.linkDistance * this.linkDistance;
    let linkCount = 0;

    outer: for (let i = 0; i < this.count; i++) {
      for (let j = i + 1; j < this.count; j++) {
        const ix = i * 3, jx = j * 3;
        const dx = positions[ix] - positions[jx];
        const dy = positions[ix + 1] - positions[jx + 1];
        const dz = positions[ix + 2] - positions[jx + 2];
        const dsq = dx * dx + dy * dy + dz * dz;
        if (dsq < maxDistSq) {
          const o = linkCount * 6;
          linePositions[o] = positions[ix];
          linePositions[o + 1] = positions[ix + 1];
          linePositions[o + 2] = positions[ix + 2];
          linePositions[o + 3] = positions[jx];
          linePositions[o + 4] = positions[jx + 1];
          linePositions[o + 5] = positions[jx + 2];
          linkCount++;
          if (linkCount >= this.maxLinks) break outer;
        }
      }
    }

    this.lines.geometry.setDrawRange(0, linkCount * 2);
    this.lines.geometry.attributes.position.needsUpdate = true;

    // lines brighten slightly with scroll speed
    const v = Math.min(Math.abs(this.scrollVelocity), 1);
    this.lineMaterial.opacity = 0.14 + v * 0.12;
  }

  _updateColors() {
    zoneColor(this.scrollProgress, this.color);
    this.pointsMaterial.color.copy(this.color);
    this.lineMaterial.color.copy(this.color);
  }

  _updateCamera() {
    if (this.reducedMotion) {
      if (this.solar) this.solar.updateCamera(this.camera, this.routeT, this.tilt, true);
      return;
    }
    // gentle twinkle + drift on the distant stars
    const t = performance.now() / 1000;
    this.starMaterial.opacity = 0.45 + Math.sin(t * 0.8) * 0.15;
    this.starfield.rotation.z = t * 0.004;

    this.tilt.lerp(this.targetTilt, 0.05);
    if (this.solar) {
      // the solar system rig flies the camera planet-to-planet
      this.solar.updateCamera(this.camera, this.routeT, this.isMobile ? { x: 0, y: 0 } : this.tilt);
    }
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose() {
    this.running = false;
    window.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.points.geometry.dispose();
    this.pointsMaterial.dispose();
    this.starfield.geometry.dispose();
    this.starMaterial.dispose();
    this.lines.geometry.dispose();
    this.lineMaterial.dispose();
    this.renderer.dispose();
  }
}
