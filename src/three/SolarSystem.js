import * as THREE from 'three';

// One body per page section, strung along a winding route into deep space.
// The four "worlds" each look like what they do:
//   layered  — the lakehouse, banded bronze / silver / gold (medallion layers)
//   shield   — the risk engine, wrapped in a slowly turning lattice shell
//   linked   — the relay, tethered to satellites (the outside tools)
//   radar    — the AI SOC, swept by a radar beam with blinking alerts
const BODIES = {
  about:        { r: 2.2, color: '#2dd4bf', type: 'rocky', moons: 1 },
  lakehouse:    { r: 4.0, color: '#f4b860', type: 'layered' },
  risk:         { r: 3.7, color: '#fb7185', type: 'shield' },
  integrations: { r: 3.5, color: '#22d3ee', type: 'linked' },
  soc:          { r: 3.9, color: '#a78bfa', type: 'radar' },
  logbook:      { r: 2.6, color: '#93c5fd', type: 'ringed' },
  toolkit:      { r: 2.3, color: '#38bdf8', type: 'rocky', moons: 4 },
  projects:     { r: 2.4, color: '#c4b5fd', type: 'belt' },
  education:    { r: 2.3, color: '#34d399', type: 'rocky', moons: 2 },
  contact:      { r: 2.2, color: '#fbbf24', type: 'beacon' },
};

const SUN_POS = new THREE.Vector3(12, 4, -6);
const LEG = 28; // z distance between stops

const ATMO_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const ATMO_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uBoost;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.5);
    gl_FragColor = vec4(uColor, rim * (0.85 + uBoost));
  }
`;

const additive = (color, opacity, extra = {}) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    ...extra,
  });

function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,240,210,0.7)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// bronze / silver / gold bands — the medallion layers, wrapped round a planet
function makeLayerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const bands = ['#8a5a32', '#b9773f', '#c7ccd6', '#9aa3b2', '#f4c76a', '#e8a93a', '#c7ccd6', '#b9773f', '#8a5a32'];
  const h = canvas.height / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, i * h, 16, h + 1);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function atmosphere(radius, color) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uBoost: { value: 0 } },
    vertexShader: ATMO_VERT,
    fragmentShader: ATMO_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 32, 32), mat);
}

export class SolarSystem {
  /** @param {string[]} stopIds section ids after the hero, in page order */
  constructor(scene, stopIds, { isMobile = false, reducedMotion = false } = {}) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.reducedMotion = reducedMotion;
    this.group = new THREE.Group();
    this.planets = [];
    this.moons = [];
    this.animators = []; // per-planet update callbacks
    this.pulses = [];
    this.glowTexture = makeGlowTexture();

    this._buildLights();
    this._buildSun();
    stopIds.forEach((id, i) => this._buildPlanet(id, i));
    this._buildRoute();
    this._buildCameraStops();

    this.camPos = new THREE.Vector3(0, 2, 34);
    this.camLook = new THREE.Vector3(0, 0, 0);

    scene.add(this.group);
  }

  get routeDepth() {
    return this.planets.at(-1).pos.z;
  }

  _buildLights() {
    this.group.add(new THREE.HemisphereLight(0x8899ff, 0x080a14, 0.8));
    const sunLight = new THREE.PointLight(0xfff3d6, 2.2, 0, 0);
    sunLight.position.copy(SUN_POS);
    this.group.add(sunLight);
    // a soft key light that travels with the route so far planets aren't dark
    const key = new THREE.DirectionalLight(0xdfe8ff, 0.9);
    key.position.set(6, 10, 12);
    this.group.add(key);
  }

  _buildSun() {
    const detail = this.isMobile ? 24 : 48;
    this.sun = new THREE.Mesh(
      new THREE.SphereGeometry(5, detail, detail),
      new THREE.MeshBasicMaterial({ color: 0xffd98a })
    );
    this.sun.position.copy(SUN_POS);
    this.group.add(this.sun);

    const corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xffc25e,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    corona.scale.setScalar(26);
    corona.position.copy(SUN_POS);
    this.sunCorona = corona;
    this.group.add(corona);
  }

  _buildPlanet(id, i) {
    const cfg = BODIES[id] ?? { r: 2.4, color: '#93c5fd', type: 'rocky' };
    const side = i % 2 === 0 ? -1 : 1;
    const pos = new THREE.Vector3(
      side * (cfg.r > 3 ? 17 : 15),
      Math.sin(i * 1.7) * 4,
      -LEG * (i + 1)
    );
    const detail = this.isMobile ? 24 : 48;
    const pivot = new THREE.Group();
    pivot.position.copy(pos);

    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.6,
      metalness: 0.1,
      emissive: cfg.color,
      emissiveIntensity: 0.28,
      flatShading: cfg.type === 'rocky',
    });
    if (cfg.type === 'layered') {
      mat.map = makeLayerTexture();
      mat.color.set('#ffffff');
      mat.emissiveIntensity = 0.12;
    }
    const body = new THREE.Mesh(new THREE.SphereGeometry(cfg.r, detail, detail), mat);
    body.rotation.z = cfg.type === 'layered' ? 0.35 : 0;
    pivot.add(body);
    const atmo = atmosphere(cfg.r, cfg.color);
    pivot.add(atmo);

    const builder = this[`_type_${cfg.type}`];
    if (builder) builder.call(this, pivot, cfg, body);

    for (let m = 0; m < (cfg.moons || 0); m++) this._addMoon(pivot, cfg.r, m, 0xcdd8ee);

    this.group.add(pivot);
    this.planets.push({ id, ...cfg, pivot, body, atmo, pos, visited: false });
  }

  _addMoon(pivot, r, i, color, size = 0.16) {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(r * size, 12, 12),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4, roughness: 0.8 })
    );
    moon.userData = {
      orbitR: r * (1.9 + i * 0.6),
      speed: 0.5 - i * 0.08,
      phase: Math.random() * Math.PI * 2,
      tiltY: (Math.random() - 0.5) * 0.8,
    };
    this.moons.push(moon);
    pivot.add(moon);
    return moon;
  }

  // ---- world types ----

  _type_layered(pivot, cfg) {
    // a thin gold ring — the serving layer skimming the top
    const ring = new THREE.Mesh(new THREE.RingGeometry(cfg.r * 1.5, cfg.r * 1.56, 96), additive(cfg.color, 0.55));
    ring.rotation.x = Math.PI / 2.3;
    pivot.add(ring);
  }

  _type_shield(pivot, cfg) {
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(cfg.r * 1.42, 1),
      new THREE.MeshBasicMaterial({ color: cfg.color, wireframe: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pivot.add(shell);
    this.animators.push((t) => {
      shell.rotation.y = t * 0.15;
      shell.rotation.x = t * 0.07;
    });
  }

  _type_linked(pivot, cfg) {
    // three satellites on tethers; the tethers pulse like data on the wire
    const sats = [0, 1, 2].map((i) => {
      const sat = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.r * 0.22, cfg.r * 0.22, cfg.r * 0.22),
        new THREE.MeshStandardMaterial({ color: 0xe6f6ff, emissive: cfg.color, emissiveIntensity: 0.6 })
      );
      sat.userData = { orbitR: cfg.r * (2.0 + i * 0.45), speed: 0.35 - i * 0.07, phase: (i * Math.PI * 2) / 3, tilt: (i - 1) * 0.45 };
      pivot.add(sat);
      return sat;
    });
    const tetherGeo = new THREE.BufferGeometry();
    tetherGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sats.length * 6), 3));
    const tetherMat = new THREE.LineBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    pivot.add(new THREE.LineSegments(tetherGeo, tetherMat));

    this.animators.push((t) => {
      const arr = tetherGeo.attributes.position.array;
      sats.forEach((s, i) => {
        const { orbitR, speed, phase, tilt } = s.userData;
        const a = t * speed + phase;
        s.position.set(Math.cos(a) * orbitR, Math.sin(a) * orbitR * tilt, Math.sin(a) * orbitR);
        s.rotation.set(t, t * 0.7, 0);
        arr.set([0, 0, 0, s.position.x, s.position.y, s.position.z], i * 6);
      });
      tetherGeo.attributes.position.needsUpdate = true;
      tetherMat.opacity = 0.3 + (Math.sin(t * 3) * 0.5 + 0.5) * 0.4;
    });
  }

  _type_radar(pivot, cfg) {
    const plane = new THREE.Group();
    plane.rotation.x = Math.PI / 2.25;
    pivot.add(plane);
    plane.add(new THREE.Mesh(new THREE.RingGeometry(cfg.r * 1.45, cfg.r * 2.25, 96), additive(cfg.color, 0.12)));
    const sweep = new THREE.Mesh(new THREE.RingGeometry(cfg.r * 1.45, cfg.r * 2.25, 48, 1, 0, Math.PI / 5), additive(cfg.color, 0.55));
    plane.add(sweep);

    // alert blips on the surface
    const blips = [];
    for (let i = 0; i < 7; i++) {
      const blip = new THREE.Mesh(new THREE.SphereGeometry(cfg.r * 0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      const v = new THREE.Vector3().randomDirection().multiplyScalar(cfg.r * 1.01);
      blip.position.copy(v);
      blip.userData.phase = Math.random() * Math.PI * 2;
      pivot.add(blip);
      blips.push(blip);
    }
    this.animators.push((t) => {
      sweep.rotation.z = -t * 1.1;
      blips.forEach((b) => (b.material.opacity = Math.max(0, Math.sin(t * 2.2 + b.userData.phase))));
    });
  }

  _type_ringed(pivot, cfg) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(cfg.r * 1.45, cfg.r * 2.2, 64), additive(cfg.color, 0.32));
    ring.rotation.x = Math.PI / 2.4;
    pivot.add(ring);
  }

  _type_belt(pivot, cfg) {
    const count = this.isMobile ? 36 : 80;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = cfg.r * (1.7 + Math.random() * 0.9);
      positions.set([Math.cos(angle) * dist, (Math.random() - 0.5) * 0.8, Math.sin(angle) * dist], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const belt = new THREE.Points(geo, new THREE.PointsMaterial({ color: cfg.color, size: 0.18, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    pivot.add(belt);
    this.animators.push((t) => (belt.rotation.y = t * 0.08));
  }

  _type_beacon(pivot, cfg) {
    const rings = [0, 1, 2].map((i) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(cfg.r * 1.3, cfg.r * 1.38, 48), additive(cfg.color, 0.6));
      ring.userData.phase = i / 3;
      pivot.add(ring);
      return ring;
    });
    this.animators.push((t) => {
      for (const ring of rings) {
        const cycle = (t * 0.4 + ring.userData.phase) % 1;
        ring.scale.setScalar(1 + cycle * 1.6);
        ring.material.opacity = 0.6 * (1 - cycle);
      }
    });
  }

  _buildRoute() {
    const waypoints = [SUN_POS.clone(), ...this.planets.map((p) => p.pos.clone())];
    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.5);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(500));
    this.group.add(
      new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
      )
    );
  }

  _buildCameraStops() {
    // stop 0 = hero (gazing at the sun); then hover beside each planet,
    // looking slightly past it so the planet sits off-centre behind the content
    const pull = this.isMobile ? 1.35 : 1;
    this.stops = [
      { pos: new THREE.Vector3(0, 2, 34), look: new THREE.Vector3(0, 1, 0) },
      ...this.planets.map((p, i) => {
        // look a little left of every planet, so it sits to the right of the
        // content column instead of behind the text. Worlds get a close-up;
        // the small bodies are seen from further off so they stay in the back.
        const world = p.r > 3;
        const sideShift = this.isMobile ? -3.5 : world ? -9 : -11;
        const dist = world ? p.r * 3 + 7 : 20;
        return {
          pos: new THREE.Vector3(p.pos.x * 0.45, p.pos.y + 1.5, p.pos.z + dist * pull),
          look: new THREE.Vector3(p.pos.x + sideShift, p.pos.y, p.pos.z),
        };
      }),
    ];
  }

  /** Mark a world as landed on: a probe moon joins its orbit and the
   *  atmosphere flares once. Returns false if it was already visited. */
  markVisited(id) {
    const p = this.planets.find((pl) => pl.id === id);
    if (!p || p.visited) return false;
    p.visited = true;
    this._addMoon(p.pivot, p.r, 3, 0xffffff, 0.09);
    if (this.reducedMotion) return true;
    const pulse = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.2, p.r * 1.28, 64), additive(p.color, 0.9));
    pulse.userData = { born: performance.now() / 1000, atmo: p.atmo };
    p.pivot.add(pulse);
    this.pulses.push(pulse);
    return true;
  }

  /** t in [0, stops-1]: eases within each leg so the camera dwells at planets. */
  updateCamera(camera, t, tilt, immediate = false) {
    const max = this.stops.length - 1;
    const clamped = THREE.MathUtils.clamp(t, 0, max);
    const i = Math.min(Math.floor(clamped), max - 1);
    const frac = THREE.MathUtils.smootherstep(clamped - i, 0, 1);

    const targetPos = this.stops[i].pos.clone().lerp(this.stops[i + 1].pos, frac);
    const targetLook = this.stops[i].look.clone().lerp(this.stops[i + 1].look, frac);

    if (immediate) {
      this.camPos.copy(targetPos);
      this.camLook.copy(targetLook);
    } else {
      this.camPos.lerp(targetPos, 0.055);
      this.camLook.lerp(targetLook, 0.055);
    }

    camera.position.set(this.camPos.x + tilt.x * 2.5, this.camPos.y + tilt.y * 1.8, this.camPos.z);
    camera.lookAt(this.camLook);
  }

  /** Section id of the body under the given NDC coords ('hero' for the sun), or null. */
  hitTest(ndcX, ndcY, camera) {
    this._raycaster ??= new THREE.Raycaster();
    this._raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
    const hits = this._raycaster.intersectObjects([this.sun, ...this.planets.map((p) => p.body)], false);
    if (!hits.length) return null;
    const obj = hits[0].object;
    if (obj === this.sun) return 'hero';
    return this.planets.find((p) => p.body === obj)?.id ?? null;
  }

  update(time) {
    this.sun.rotation.y = time * 0.05;
    this.sunCorona.material.opacity = 0.8 + Math.sin(time * 1.3) * 0.12;

    for (const p of this.planets) p.body.rotation.y = time * 0.12;
    for (const fn of this.animators) fn(time);

    for (const moon of this.moons) {
      const { orbitR, speed, phase, tiltY } = moon.userData;
      const a = time * speed + phase;
      moon.position.set(Math.cos(a) * orbitR, Math.sin(a) * orbitR * tiltY, Math.sin(a) * orbitR);
    }

    this.pulses = this.pulses.filter((pulse) => {
      const age = time - pulse.userData.born;
      const k = Math.min(age / 1.6, 1);
      pulse.lookAt(this.camPos);
      pulse.scale.setScalar(1 + k * 2.2);
      pulse.material.opacity = 0.9 * (1 - k);
      pulse.userData.atmo.material.uniforms.uBoost.value = 0.8 * (1 - k);
      if (k >= 1) {
        pulse.parent.remove(pulse);
        return false;
      }
      return true;
    });
  }
}
