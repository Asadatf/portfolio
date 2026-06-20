import * as THREE from 'three';

// One planet per section, strung along a winding route into deep space.
const PLANETS = [
  { id: 'about',     pos: [-18, -3, -28],  r: 3.2, color: '#2dd4bf', type: 'rocky',  moons: 1 },
  { id: 'skills',    pos: [17, 4, -56],    r: 3.6, color: '#38bdf8', type: 'ringed', moons: 3 },
  { id: 'projects',  pos: [-16, -5, -84],  r: 3.0, color: '#a78bfa', type: 'belt' },
  { id: 'education', pos: [16, -2, -112],  r: 2.8, color: '#34d399', type: 'rocky',  moons: 2 },
  { id: 'career',    pos: [-17, 3, -140],  r: 4.2, color: '#8b5cf6', type: 'ringed' },
  { id: 'contact',   pos: [0, 0, -168],    r: 2.4, color: '#fbbf24', type: 'beacon' },
];

const SUN_POS = new THREE.Vector3(12, 4, -6);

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
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.5);
    gl_FragColor = vec4(uColor, rim * 0.85);
  }
`;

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

function atmosphere(radius, color) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: ATMO_VERT,
    fragmentShader: ATMO_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 32, 32), mat);
}

export class SolarSystem {
  constructor(scene, { isMobile = false } = {}) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.group = new THREE.Group();
    this.planets = [];
    this.moons = [];
    this.beaconRings = [];
    this.glowTexture = makeGlowTexture();

    this._buildLights();
    this._buildSun();
    PLANETS.forEach((cfg) => this._buildPlanet(cfg));
    this._buildRoute();
    this._buildCameraStops();

    this.camPos = new THREE.Vector3(0, 2, 34);
    this.camLook = new THREE.Vector3(0, 0, 0);

    scene.add(this.group);
  }

  _buildLights() {
    this.group.add(new THREE.HemisphereLight(0x8899ff, 0x080a14, 0.7));
    const sunLight = new THREE.PointLight(0xfff3d6, 2.2, 0, 0);
    sunLight.position.copy(SUN_POS);
    this.group.add(sunLight);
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

  _buildPlanet(cfg) {
    const detail = this.isMobile ? 20 : 40;
    const pos = new THREE.Vector3(...cfg.pos);
    const pivot = new THREE.Group();
    pivot.position.copy(pos);

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.r, detail, detail),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        roughness: 0.6,
        metalness: 0.1,
        emissive: cfg.color,
        emissiveIntensity: 0.28,
        flatShading: cfg.type === 'rocky',
      })
    );
    pivot.add(body);
    pivot.add(atmosphere(cfg.r, cfg.color));

    if (cfg.type === 'ringed') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(cfg.r * 1.45, cfg.r * 2.2, 64),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2.4;
      pivot.add(ring);
    }

    if (cfg.type === 'belt') {
      const beltCount = this.isMobile ? 36 : 80;
      const positions = new Float32Array(beltCount * 3);
      for (let i = 0; i < beltCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = cfg.r * (1.7 + Math.random() * 0.9);
        positions[i * 3] = Math.cos(angle) * dist;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
        positions[i * 3 + 2] = Math.sin(angle) * dist;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const belt = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: cfg.color,
          size: 0.18,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      belt.userData.isBelt = true;
      pivot.add(belt);
    }

    if (cfg.type === 'beacon') {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(cfg.r * 1.3, cfg.r * 1.38, 48),
          new THREE.MeshBasicMaterial({
            color: cfg.color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        ring.userData.phase = i / 3;
        this.beaconRings.push(ring);
        pivot.add(ring);
      }
    }

    for (let i = 0; i < (cfg.moons || 0); i++) {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(cfg.r * 0.16, 12, 12),
        new THREE.MeshStandardMaterial({
          color: 0xcdd8ee,
          emissive: 0xcdd8ee,
          emissiveIntensity: 0.3,
          roughness: 0.8,
        })
      );
      moon.userData = {
        orbitR: cfg.r * (1.9 + i * 0.7),
        speed: 0.5 - i * 0.12,
        phase: Math.random() * Math.PI * 2,
        tiltY: (Math.random() - 0.5) * 0.8,
      };
      this.moons.push(moon);
      pivot.add(moon);
    }

    this.group.add(pivot);
    this.planets.push({ ...cfg, pivot, body, pos });
  }

  _buildRoute() {
    // faint luminous thread connecting sun → planets: the journey's path
    const waypoints = [SUN_POS.clone(), ...this.planets.map((p) => p.pos.clone())];
    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.5);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(300));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.group.add(line);
  }

  _buildCameraStops() {
    // stop 0 = hero (gazing at the sun); stops 1..6 hover beside each planet,
    // looking slightly past it so the planet sits off-centre behind the content
    this.stops = [
      { pos: new THREE.Vector3(0, 2, 34), look: new THREE.Vector3(0, 1, 0) },
      ...this.planets.map((p) => {
        const sideShift = p.id === 'contact' ? 0 : p.pos.x < 0 ? 5.5 : -5.5;
        return {
          pos: new THREE.Vector3(p.pos.x * 0.45, p.pos.y + 1.5, p.pos.z + p.r * 3 + 7),
          look: new THREE.Vector3(p.pos.x + sideShift, p.pos.y, p.pos.z),
        };
      }),
    ];
  }

  /**
   * t in [0, stops-1]: fractional index along the route.
   * Eases within each leg so the camera dwells at planets and glides between.
   */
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

    camera.position.set(
      this.camPos.x + tilt.x * 2.5,
      this.camPos.y + tilt.y * 1.8,
      this.camPos.z
    );
    camera.lookAt(this.camLook);
  }

  /** Returns the section id of the planet (or 'hero' for the sun) under the
   *  given normalized device coords, or null. */
  hitTest(ndcX, ndcY, camera) {
    this._raycaster ??= new THREE.Raycaster();
    this._raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
    const objects = [this.sun, ...this.planets.map((p) => p.body)];
    const hits = this._raycaster.intersectObjects(objects, false);
    if (!hits.length) return null;
    const obj = hits[0].object;
    if (obj === this.sun) return 'hero';
    return this.planets.find((p) => p.body === obj)?.id ?? null;
  }

  update(time) {
    this.sun.rotation.y = time * 0.05;
    this.sunCorona.material.opacity = 0.8 + Math.sin(time * 1.3) * 0.12;

    for (const p of this.planets) {
      p.body.rotation.y = time * 0.12;
      const belt = p.pivot.children.find((c) => c.userData.isBelt);
      if (belt) belt.rotation.y = time * 0.08;
    }

    for (const moon of this.moons) {
      const { orbitR, speed, phase, tiltY } = moon.userData;
      const a = time * speed + phase;
      moon.position.set(
        Math.cos(a) * orbitR,
        Math.sin(a) * orbitR * tiltY,
        Math.sin(a) * orbitR
      );
    }

    for (const ring of this.beaconRings) {
      const cycle = (time * 0.4 + ring.userData.phase) % 1;
      ring.scale.setScalar(1 + cycle * 1.6);
      ring.material.opacity = 0.6 * (1 - cycle);
    }
  }
}
