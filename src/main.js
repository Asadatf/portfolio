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

// ---------- Render the four worlds ----------
const worldsHost = $('#worlds');
worldsHost.outerHTML = WORLDS.map(
  (w) => `
  <section class="section world" id="${w.id}" style="--accent:${w.accent}" data-world>
    <div class="wrap">
      <header class="world__head">
        <p class="kicker reveal"><span class="world__num">World ${w.num}</span> · ${esc(w.period)} · ${esc(w.role)}</p>
        <h2 class="title reveal">${esc(w.name)}</h2>
        <p class="world__tagline reveal">${esc(w.tagline)}</p>
        <p class="world__planet reveal"><span class="world__glyph" aria-hidden="true"></span>${esc(w.planetNote)}</p>
      </header>

      <div class="world__flows reveal">${w.flows.map((f, i) => renderFlow(f, i, w.id)).join('')}</div>

      <div class="world__grid">
        <div class="world__log reveal">
          <h3 class="sub">Mission log</h3>
          ${w.log
            .map(
              (e, i) => `
            <details class="mlog"${i === 0 ? ' open' : ''}>
              <summary><span class="mlog__when">${esc(e.when)}</span><span class="mlog__what">${esc(e.what)}</span></summary>
              <ul>${e.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
            </details>`
            )
            .join('')}
        </div>
        <aside class="world__side reveal">
          <h3 class="sub">Moons <span class="sub__note">the tech in orbit</span></h3>
          <ul class="chips">${w.moons.map(chip).join('')}</ul>
          <h3 class="sub">Learned here</h3>
          <ul class="learned">${w.learned.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        </aside>
      </div>
    </div>
  </section>`
).join('');

const flowControllers = {};
WORLDS.forEach((w) => {
  flowControllers[w.id] = w.flows.map((f, i) => wireFlow($(`#${w.id}-flow-${i}`), f, { reducedMotion }));
});

// hero: the four worlds as quick jumps
$('#heroWorlds').innerHTML = WORLDS.map(
  (w) => `<a href="#${w.id}" style="--accent:${w.accent}" data-world-chip="${w.id}"><i></i>${esc(w.name.replace('The ', ''))}</a>`
).join('');

// logbook: which worlds each role visited
$$('.logbook__worlds').forEach((el) => {
  el.innerHTML =
    'Worlds: ' +
    el.dataset.worlds
      .split(' ')
      .map((id) => WORLDS.find((w) => w.id === id))
      .map((w) => `<a href="#${w.id}" style="--accent:${w.accent}">${esc(w.name.replace('The ', ''))}</a>`)
      .join('');
});

// ---------- Toolkit ----------
const TOOLKIT = [
  { label: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'SQL', 'C#'] },
  { label: 'Backend', items: ['NestJS', 'Node.js', 'Express', 'ASP.NET Core', 'TypeORM', 'REST APIs', 'Server-Sent Events', 'Webhooks'] },
  { label: 'Data engineering', items: ['Spark', 'Apache Airflow', 'Kafka', 'Iceberg', 'NiFi', 'Flink', 'Trino', 'Hive Metastore'] },
  { label: 'AI and LLM', items: ['Amazon Bedrock', 'Prompt engineering', 'LLM evaluation', 'MCP', 'AI agents', 'Claude Code'] },
  { label: 'Databases', items: ['PostgreSQL', 'MongoDB', 'SQL Server'] },
  { label: 'Cloud and DevOps', items: ['AWS', 'Azure', 'GCP', 'Kubernetes', 'Docker', 'Jenkins', 'Git', 'SonarQube', 'Vault'] },
  { label: 'Frontend and tools', items: ['React', 'Next.js', 'OpenTelemetry', 'PostHog', 'Windmill', 'Jira', 'Asana'] },
];
$('#toolkitGrid').innerHTML = TOOLKIT.map(
  (g) => `<div class="toolkit__group reveal"><h3 class="sub">${esc(g.label)}</h3><ul class="chips">${g.items.map(chip).join('')}</ul></div>`
).join('');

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
