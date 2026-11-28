import { Constellation } from './three/Constellation.js';
import { SolarSystem } from './three/SolarSystem.js';
import { WORLDS, STOPS } from './data/worlds.js';
import { renderFlow, wireFlow } from './flow.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 760px)').matches;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Icons ----------
const DEVICON = (name, variant = 'original') =>
  `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${name}/${name}-${variant}.svg`;
const SIMPLE = (slug, color = '') => `https://cdn.simpleicons.org/${slug}${color ? `/${color}` : ''}`;

const ICONS = {
  TypeScript: DEVICON('typescript'),
  JavaScript: DEVICON('javascript'),
  Python: DEVICON('python'),
  'C#': DEVICON('csharp'),
  SQL: DEVICON('azuresqldatabase'),
  NestJS: SIMPLE('nestjs'),
  'Node.js': DEVICON('nodejs'),
  Express: SIMPLE('express', 'white'),
  'ASP.NET Core': DEVICON('dotnetcore'),
  TypeORM: SIMPLE('typeorm'),
  Spark: DEVICON('apachespark'),
  'Apache Airflow': DEVICON('apacheairflow'),
  Airflow: DEVICON('apacheairflow'),
  PySpark: DEVICON('apachespark'),
  'ASP.NET': DEVICON('dotnetcore'),
  Vitest: SIMPLE('vitest'),
  JWT: SIMPLE('jsonwebtokens', 'white'),
  'Phaser.js': '/icons/phaser.png',
  TensorFlow: DEVICON('tensorflow'),
  Kafka: SIMPLE('apachekafka', 'white'),
  Iceberg: '/icons/iceberg.svg',
  Trino: SIMPLE('trino'),
  'Hive Metastore': SIMPLE('apachehive'),
  NiFi: SIMPLE('apachenifi'),
  Flink: SIMPLE('apacheflink'),
  MCP: SIMPLE('modelcontextprotocol', 'white'),
  'Claude Code': SIMPLE('claude'),
  PostgreSQL: DEVICON('postgresql'),
  MongoDB: DEVICON('mongodb'),
  'SQL Server': DEVICON('microsoftsqlserver'),
  Azure: DEVICON('azure'),
  GCP: DEVICON('googlecloud'),
  Kubernetes: DEVICON('kubernetes'),
  Docker: DEVICON('docker'),
  Jenkins: DEVICON('jenkins'),
  Git: DEVICON('git'),
  SonarQube: SIMPLE('sonarqubeserver'),
  Vault: SIMPLE('vault'),
  React: DEVICON('react'),
  'Next.js': SIMPLE('nextdotjs', 'white'),
  OpenTelemetry: SIMPLE('opentelemetry'),
  PostHog: SIMPLE('posthog'),
  Jira: SIMPLE('jira'),
  Asana: SIMPLE('asana'),
  Cloudflare: SIMPLE('cloudflare'),
};

const chip = (name) => {
  const url = ICONS[name];
  const img = url ? `<img src="${url}" alt="" loading="lazy" onerror="this.remove()" />` : '';
  return `<li>${img}${esc(name)}</li>`;
};

// ---------- Render the four worlds as short case studies ----------
$('#worlds').outerHTML = WORLDS.map(
  (w) => `
  <section class="section world" id="${w.id}" style="--accent:${w.accent}" data-world>
    <div class="wrap">
      <p class="kicker reveal"><span class="world__num">${w.num}</span> Selected work · ${esc(w.period)}</p>
      <h2 class="title reveal">${esc(w.name)}</h2>
      <div class="case reveal">
        <p class="case__problem">${esc(w.problem)}</p>
        <p class="case__stat"><span class="case__big">${esc(w.highlight.big)}</span><span class="case__small">${esc(w.highlight.small)}</span></p>
        <p class="case__built">${esc(w.built)}</p>
        <ul class="chips">${w.tags.map(chip).join('')}</ul>
      </div>
      <div class="reveal">${renderFlow(w.flow, 0, w.id)}</div>
      <p class="world__planet reveal"><span class="world__glyph" aria-hidden="true"></span>${esc(w.planetNote)}</p>
    </div>
  </section>`
).join('');

const flowControllers = {};
WORLDS.forEach((w) => {
  flowControllers[w.id] = [wireFlow($(`#${w.id}-flow-0`), w.flow, { reducedMotion })];
});

// hero: the four worlds as quick jumps
$('#heroWorlds').innerHTML = WORLDS.map(
  (w) => `<a href="#${w.id}" style="--accent:${w.accent}" data-world-chip="${w.id}"><i></i>${esc(w.name.replace('The ', ''))}</a>`
).join('');

// experience: tech tags + links to the worlds each role worked on
$$('[data-tags]').forEach((el) => {
  el.innerHTML = el.dataset.tags.split(',').map((t) => chip(t.trim())).join('');
});
$$('.logbook__worlds').forEach((el) => {
  el.innerHTML = el.dataset.worlds
    .split(' ')
    .map((id) => WORLDS.find((w) => w.id === id))
    .map((w) => `<a href="#${w.id}" style="--accent:${w.accent}"><i></i>${esc(w.name.replace('The ', ''))}</a>`)
    .join('');
});

// ---------- Three.js scene ----------
const canvas = $('#bg');
const constellation = new Constellation(canvas);
const solar = new SolarSystem(constellation.scene, STOPS.slice(1).map((s) => s.id), { isMobile, reducedMotion });
constellation.setSolar(solar);
constellation.start();
window.addEventListener('resize', () => constellation.resize(), { passive: true });

// ---------- Route nav (desktop) + HUD ----------
const routeEl = $('#route');
routeEl.innerHTML = STOPS.map(
  (s) =>
    `<a href="#${s.id}" class="route__stop${s.world ? ' route__stop--world' : ''}" style="--accent:${s.accent || '#93a1bd'}" data-stop="${s.id}">
       <span class="route__label">${esc(s.label)}</span><span class="route__dot"></span>
     </a>`
).join('');
const routeStops = $$('.route__stop', routeEl);
const hud = $('#hud');
const hudPlace = $('#hudPlace');
const hudDot = $('#hudDot');
const hudCount = $('#hudCount');

// ---------- Landing on worlds ----------
const VISIT_KEY = 'at-worlds-visited';
const visited = new Set();
const toastEl = $('#toast');
let toastTimer = null;

function toast(html, ms = 3200) {
  toastEl.innerHTML = html;
  toastEl.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), ms);
}

function updateTourUi() {
  hudCount.textContent = visited.size;
  hud.classList.toggle('is-complete', visited.size === WORLDS.length);
  routeStops.forEach((r) => r.classList.toggle('is-visited', visited.has(r.dataset.stop)));
  $$('[data-world-chip]').forEach((c) => c.classList.toggle('is-visited', visited.has(c.dataset.worldChip)));
  const left = WORLDS.filter((w) => !visited.has(w.id)).map((w) => w.name);
  $('#tourStatus').innerHTML =
    visited.size === WORLDS.length
      ? '<span class="badge">Tour complete</span> You landed on all four worlds. Thanks for flying with me.'
      : `<span class="badge badge--dim">${visited.size}/4 worlds</span> Still unexplored: ${left.map((n) => `<a href="#${WORLDS.find((w) => w.name === n).id}">${esc(n)}</a>`).join(', ')}.`;
}

function land(id, { silent = false } = {}) {
  if (visited.has(id)) return;
  visited.add(id);
  solar.markVisited(id);
  try {
    localStorage.setItem(VISIT_KEY, JSON.stringify([...visited]));
  } catch {}
  updateTourUi();
  if (silent) return;
  const w = WORLDS.find((x) => x.id === id);
  const done = visited.size === WORLDS.length;
  toast(
    done
      ? `<b>All four worlds explored.</b> Tour complete. The last stop is a hello.`
      : `<i style="--accent:${w.accent}"></i><b>Landed on ${esc(w.name)}</b><span>${visited.size}/4</span>`
  );
  // the first landing runs the world's pipeline once, so you see what it does
  const ctl = flowControllers[id]?.[0];
  const flowEl = $(`#${id}-flow-0`);
  if (ctl && !ctl.running && !reducedMotion && flowEl) {
    const r = flowEl.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) ctl.run();
  }
}

try {
  JSON.parse(localStorage.getItem(VISIT_KEY) || '[]').forEach((id) => {
    if (WORLDS.some((w) => w.id === id)) land(id, { silent: true });
  });
} catch {}
updateTourUi();

// ---------- Scroll orchestration ----------
const routeSections = STOPS.map((s) => document.getElementById(s.id));
let landTimer = null;
let landingId = null;
let lastStop = -1;
let lastScrollY = window.scrollY;
let draggingBus = false;

// fractional index along the route. The camera parks at stop i while
// section i fills the view; it flies only while the next section's top
// crosses the screen (85% → 20% of the viewport).
function routeProgress() {
  const vh = window.innerHeight;
  const start = vh * 0.85;
  const end = vh * 0.2;
  let t = 0;
  for (let j = 1; j < routeSections.length; j++) {
    const top = routeSections[j].getBoundingClientRect().top;
    t += Math.min(Math.max((start - top) / (start - end), 0), 1);
  }
  return t;
}

function onScroll() {
  const rt = routeProgress();
  constellation.setScrollProgress(rt / (STOPS.length - 1));
  constellation.setRouteT(rt);

  const velocity = (window.scrollY - lastScrollY) / 60;
  lastScrollY = window.scrollY;
  if (!reducedMotion) constellation.setScrollVelocity(velocity);

  const idx = Math.round(rt);
  const stop = STOPS[idx];
  if (idx !== lastStop) {
    lastStop = idx;
    hudPlace.textContent = stop.label;
    hudDot.style.setProperty('--accent', stop.accent || '#93a1bd');
    routeStops.forEach((r, i) => r.classList.toggle('is-current', i === idx));
    $$('.nav__links a').forEach((a) => {
      const sec = a.dataset.section;
      a.classList.toggle('is-active', sec === stop.id || (sec === 'worlds' && !!stop.world));
    });
  }

  // landing: parked at a world for a moment counts as a visit
  const parked = Math.abs(rt - idx) < 0.15;
  const target = parked && stop.world && !visited.has(stop.id) ? stop.id : null;
  if (target !== landingId) {
    clearTimeout(landTimer);
    landingId = target;
    if (target) landTimer = setTimeout(() => land(target), 900);
  }

  if (!draggingBus) updateBusVisual(3 + eduLocalProgress() * 94);
}

// ---------- Education bus ----------
const eduBus = $('#eduBus');
const eduRoad = $('.edu-road');
const eduStops = $$('.edu-stop');
const eduCelebrate = $('#eduCelebrate');

function eduLocalProgress() {
  const road = eduRoad.getBoundingClientRect();
  const vh = window.innerHeight;
  const start = vh * 0.8;
  const end = vh * 0.25;
  return Math.min(Math.max((start - road.top) / (start - end), 0), 1);
}

function updateBusVisual(pos) {
  eduBus.style.left = `${pos}%`;
  eduStops.forEach((s) => {
    s.classList.toggle('is-reached', pos >= parseFloat(s.style.getPropertyValue('--pos')) - 1);
  });
}

let celebrated = false;
let lastDragX = 0;
function celebrate() {
  celebrated = true;
  eduCelebrate.hidden = false;
  for (let i = 0; i < 12; i++) {
    const bit = document.createElement('span');
    bit.className = 'edu-confetti';
    bit.textContent = ['✨', '🎓', '⭐'][i % 3];
    bit.style.left = `${86 + Math.random() * 11}%`;
    bit.style.animationDelay = `${Math.random() * 0.4}s`;
    eduRoad.appendChild(bit);
    setTimeout(() => bit.remove(), 2200);
  }
  setTimeout(() => (eduCelebrate.hidden = true), 3200);
}

eduBus.addEventListener('pointerdown', (e) => {
  draggingBus = true;
  lastDragX = e.clientX;
  eduRoad.classList.add('is-driving');
  eduBus.setPointerCapture(e.pointerId);
  e.preventDefault();
});
eduBus.addEventListener('pointermove', (e) => {
  if (!draggingBus) return;
  const rect = eduRoad.getBoundingClientRect();
  const pct = Math.min(Math.max(((e.clientX - rect.left) / rect.width) * 100, 3), 97);
  if (Math.abs(e.clientX - lastDragX) > 2) {
    eduBus.style.transform = `translateX(-50%) scaleX(${e.clientX < lastDragX ? 1 : -1})`;
    lastDragX = e.clientX;
  }
  updateBusVisual(pct);
  if (pct >= 96 && !celebrated) celebrate();
  if (pct < 88) celebrated = false;
});
const endBusDrag = () => {
  if (!draggingBus) return;
  draggingBus = false;
  eduRoad.classList.remove('is-driving');
  eduBus.style.transform = '';
};
eduBus.addEventListener('pointerup', endBusDrag);
eduBus.addEventListener('pointercancel', endBusDrag);

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll, { passive: true });
onScroll();

// ---------- Avatar lightbox ----------
const modal = $('#avatarModal');
const modalImg = $('#avatarModalImg');
const modalTag = $('#avatarModalTag');
const modalClose = $('#avatarModalClose');
let lastFocused = null;

function openModal(img) {
  lastFocused = img;
  modalImg.src = img.src;
  modalImg.alt = img.alt;
  modalTag.textContent = img.dataset.tag || '';
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add('is-open'));
  modalClose.focus();
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  modal.classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => (modal.hidden = true), 300);
  lastFocused?.focus();
}
$$('.edu-figure__img').forEach((img) => {
  img.addEventListener('click', () => openModal(img));
  img.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openModal(img);
    }
  });
});
modalClose.addEventListener('click', closeModal);
$('#avatarModalBackdrop').addEventListener('click', closeModal);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) closeModal();
});

// ---------- Scroll reveals ----------
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);
$$('.reveal').forEach((el) => revealObserver.observe(el));

// ---------- Clickable 3D planets ----------
const INTERACTIVE = 'a, button, img, li, summary, details, input, [role="button"], [tabindex], .nav, .card, .flow, .edu-bus';
function planetAt(e) {
  if (e.target.closest(INTERACTIVE)) return null;
  return solar.hitTest((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1, constellation.camera);
}
window.addEventListener('click', (e) => {
  const id = planetAt(e);
  if (id) document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
});
if (!isMobile) {
  window.addEventListener('mousemove', (e) => document.body.classList.toggle('planet-hover', !!planetAt(e)), { passive: true });
}

// ---------- Mobile nav ----------
const navToggle = $('#navToggle');
const navLinks = $('#navLinks');
const setNav = (open) => {
  navLinks.classList.toggle('is-open', open);
  navToggle.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
};
navToggle.addEventListener('click', () => setNav(!navLinks.classList.contains('is-open')));
$$('a', navLinks).forEach((a) => a.addEventListener('click', () => setNav(false)));
hud.addEventListener('click', () => setNav(true));
