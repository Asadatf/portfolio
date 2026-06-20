import { Constellation } from './three/Constellation.js';
import { SolarSystem } from './three/SolarSystem.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 760px)').matches;

// ---------- Three.js scene ----------
const canvas = document.getElementById('bg');
const constellation = new Constellation(canvas);
const solar = new SolarSystem(constellation.scene, { isMobile });
constellation.setSolar(solar);
constellation.start();

window.addEventListener('resize', () => constellation.resize(), { passive: true });

// ---------- Scroll orchestration ----------
const timelineEl = document.getElementById('timeline');
const educationSection = document.getElementById('education');
const spineFill = document.getElementById('spineFill');
const progressBar = document.getElementById('scrollProgressBar');
const milestones = [...document.querySelectorAll('.milestone')];
const eduBus = document.getElementById('eduBus');
const careerUfo = document.getElementById('careerUfo');
const eduStops = [...document.querySelectorAll('.edu-stop')];
const eduCards = [...document.querySelectorAll('.edu-card')];

let lastScrollY = window.scrollY;
let draggingBus = false; // user is dragging the bus along the road
let hudStops = null; // assigned once the star HUD is built
let hudShip = null;

function eduLocalProgress() {
  // anchored to the road itself: the bus boards as the road settles into view
  // and reaches university while the road is still fully on screen
  const road = document.querySelector('.edu-road').getBoundingClientRect();
  const vh = window.innerHeight;
  const start = vh * 0.78; // road top here → bus at home
  const end = vh * 0.22;   // road top here → bus arrives at university
  return Math.min(Math.max((start - road.top) / (start - end), 0), 1);
}

// fractional index along the planet route: 0=hero … 6=contact
const routeSections = ['hero', 'about', 'skills', 'projects', 'education', 'career', 'contact']
  .map((id) => document.getElementById(id));

function routeProgress() {
  // The camera parks at planet i for as long as section i fills the viewport.
  // Each transit only happens while the NEXT section's top crosses the screen
  // (85% → 20% of viewport height), so flight = section handoff, dwell = reading.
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
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const progress = max > 0 ? window.scrollY / max : 0;

  constellation.setScrollProgress(progress);
  const rt = routeProgress();
  constellation.setRouteT(rt);
  updateStarHud(rt);
  progressBar.style.width = `${progress * 100}%`;

  const velocity = (window.scrollY - lastScrollY) / 60;
  lastScrollY = window.scrollY;
  if (!reducedMotion) constellation.setScrollVelocity(velocity);

  // Career: the ship rides your reading position — it's at the first planet
  // while you read the first card and lands on the last as you reach the end
  const tlRect = timelineEl.getBoundingClientRect();
  const readY = window.innerHeight * 0.45;
  const cp = Math.min(Math.max((readY - tlRect.top) / tlRect.height, 0), 1);
  spineFill.style.height = `${cp * 100}%`;
  careerUfo.style.top = `${cp * 100}%`;
  milestones.forEach((m) => {
    m.classList.toggle('is-lit', m.getBoundingClientRect().top < readY + 24);
  });

  // Education: scroll drives the bus unless the user is mid-drag;
  // any scroll after a drag seamlessly resumes the scroll-driven position
  if (!draggingBus) {
    const ep = eduLocalProgress();
    updateBusVisual(2 + ep * 96); // travels from 2% (home) to 98% (university)
  }
}

function updateBusVisual(busPos) {
  eduBus.style.left = `${busPos}%`;
  eduStops.forEach((stop, i) => {
    const reached = busPos >= parseFloat(stop.style.getPropertyValue('--pos')) - 1;
    stop.classList.toggle('is-reached', reached);
    if (eduCards[i]) eduCards[i].classList.toggle('is-reached', reached);
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- Bus drag : grab it and drive it yourself ----------
const eduCelebrate = document.getElementById('eduCelebrate');
const eduRoad = document.querySelector('.edu-road');

let celebrated = false;
let lastDragX = 0;

function celebrate() {
  celebrated = true;
  eduCelebrate.hidden = false;
  for (let i = 0; i < 14; i++) {
    const bit = document.createElement('span');
    bit.className = 'edu-confetti';
    bit.textContent = ['🎉', '✨', '🎓', '⭐'][i % 4];
    bit.style.left = `${88 + Math.random() * 10}%`;
    bit.style.animationDelay = `${Math.random() * 0.4}s`;
    eduRoad.appendChild(bit);
    setTimeout(() => bit.remove(), 2200);
  }
  setTimeout(() => { eduCelebrate.hidden = true; }, 3500);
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
  const pct = Math.min(Math.max(((e.clientX - rect.left) / rect.width) * 100, 2), 98);
  // face the direction of travel (emoji faces left by default)
  if (Math.abs(e.clientX - lastDragX) > 2) {
    eduBus.style.transform = `translateX(-50%) scaleX(${e.clientX < lastDragX ? 1 : -1})`;
    lastDragX = e.clientX;
  }
  updateBusVisual(pct);
  if (pct >= 97 && !celebrated) celebrate();
  if (pct < 90) celebrated = false;
});

function endBusDrag() {
  if (!draggingBus) return;
  draggingBus = false;
  eduRoad.classList.remove('is-driving');
  eduBus.style.transform = ''; // restore default facing
}
eduBus.addEventListener('pointerup', endBusDrag);
eduBus.addEventListener('pointercancel', endBusDrag);

// ---------- Avatar lightbox ----------
const avatarModal = document.getElementById('avatarModal');
const avatarModalImg = document.getElementById('avatarModalImg');
const avatarModalTag = document.getElementById('avatarModalTag');
const avatarModalClose = document.getElementById('avatarModalClose');
let lastFocusedFigure = null;

function openAvatarModal(img) {
  lastFocusedFigure = img;
  avatarModalImg.src = img.src;
  avatarModalImg.alt = img.alt;
  avatarModalTag.textContent = img.dataset.tag || '';
  avatarModal.hidden = false;
  requestAnimationFrame(() => avatarModal.classList.add('is-open'));
  avatarModalClose.focus();
  document.body.style.overflow = 'hidden';
}

function closeAvatarModal() {
  avatarModal.classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => { avatarModal.hidden = true; }, 320);
  lastFocusedFigure?.focus();
}

document.querySelectorAll('.edu-figure__img').forEach((img) => {
  img.addEventListener('click', () => openAvatarModal(img));
  img.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAvatarModal(img); }
  });
});
avatarModalClose.addEventListener('click', closeAvatarModal);
document.getElementById('avatarModalBackdrop').addEventListener('click', closeAvatarModal);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !avatarModal.hidden) closeAvatarModal();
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
  { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
);
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// ---------- Active nav highlighting ----------
const navLinks = [...document.querySelectorAll('.nav__link')];
const sections = navLinks
  .map((l) => document.getElementById(l.dataset.section))
  .filter(Boolean);

const navObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        navLinks.forEach((l) =>
          l.classList.toggle('is-active', l.dataset.section === entry.target.id)
        );
      }
    }
  },
  { rootMargin: '-45% 0px -45% 0px' }
);
sections.forEach((s) => navObserver.observe(s));

// ---------- Skill chips: cascade indices + real brand logos ----------
const DEVICON = (name, variant = 'original') =>
  `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${name}/${name}-${variant}.svg`;
const SIMPLE = (slug, color = '') =>
  `https://cdn.simpleicons.org/${slug}${color ? `/${color}` : ''}`;

const SKILL_ICONS = {
  'C#': DEVICON('csharp'),
  JavaScript: DEVICON('javascript'),
  TypeScript: DEVICON('typescript'),
  Python: DEVICON('python'),
  React: DEVICON('react'),
  'Next.js': SIMPLE('nextdotjs', 'white'),
  'Node.js': DEVICON('nodejs'),
  NestJS: SIMPLE('nestjs'),
  Express: SIMPLE('express', 'white'),
  'ASP.NET': DEVICON('dotnetcore'),
  'Phaser.js': '/icons/phaser.png', // self-hosted official wordmark (not on icon CDNs)
  AWS: DEVICON('amazonwebservices', 'original-wordmark'),
  GCP: DEVICON('googlecloud'),
  Azure: DEVICON('azure'),
  'Apache Airflow': DEVICON('apacheairflow'),
  Kafka: SIMPLE('apachekafka', 'white'),
  Spark: DEVICON('apachespark'),
  Trino: SIMPLE('trino'),
  Hive: SIMPLE('apachehive'),
  Iceberg: '/icons/iceberg.svg', // self-hosted official logo (not on icon CDNs)
  MongoDB: DEVICON('mongodb'),
  PostgreSQL: DEVICON('postgresql'),
  Strapi: SIMPLE('strapi'),
  'Payload CMS': SIMPLE('payloadcms'),
  Git: DEVICON('git'),
  Vite: DEVICON('vitejs'),
  Vercel: SIMPLE('vercel', 'white'),
};

// where each skill has actually been used — powers the tooltips
const SKILL_WHERE = {
  'C#': '.NET services at Empiric Technology',
  JavaScript: 'everywhere — from MERN internship to production APIs',
  TypeScript: 'NestJS backends at Disrupt',
  Python: 'Airflow DAGs & the Speech Emotion AI',
  React: '10Pearls, Empiric & both flagship projects',
  'Next.js': 'CMS-driven sites at Empiric',
  'Node.js': 'APIs since my 10Pearls internship',
  NestJS: 'core backend at Disrupt — my daily driver',
  Express: 'note-taking app at 10Pearls',
  'ASP.NET': 'API integrations at Empiric',
  'Phaser.js': "built CyberFort's 2D security games",
  AWS: 'lakehouse infra — S3, EKS, Lambda, API Gateway',
  GCP: 'cloud experiments & coursework',
  Azure: 'cloud experiments & coursework',
  'Apache Airflow': 'orchestrating Gold-layer pipelines at Disrupt',
  Kafka: 'streaming data into the lakehouse',
  Spark: 'heavy lifting on lakehouse data',
  Trino: 'interactive queries over Iceberg tables',
  Hive: 'metastore behind the lakehouse',
  Iceberg: 'table format powering our Gold layer',
  MongoDB: 'MERN stack & CyberFort',
  PostgreSQL: 'my relational workhorse',
  Strapi: 'CMS integrations at Empiric',
  'Payload CMS': 'CMS work at Empiric',
  Git: 'every single day',
  Vite: 'this very site + CyberFort',
  Vercel: 'deploying side projects',
};

// ---------- Shared skill tooltip ----------
const skillTip = document.createElement('div');
skillTip.className = 'skill-tip';
skillTip.setAttribute('role', 'tooltip');
document.body.appendChild(skillTip);

function showSkillTip(el, name) {
  const where = SKILL_WHERE[name];
  if (!where) return;
  skillTip.innerHTML = `<strong>${name}</strong><span>${where}</span>`;
  const r = el.getBoundingClientRect();
  skillTip.classList.add('is-shown');
  const tipW = skillTip.offsetWidth;
  const x = Math.min(Math.max(r.left + r.width / 2 - tipW / 2, 10), window.innerWidth - tipW - 10);
  const y = r.top - skillTip.offsetHeight - 10;
  skillTip.style.left = `${x}px`;
  skillTip.style.top = `${y < 8 ? r.bottom + 10 : y}px`;
}
function hideSkillTip() { skillTip.classList.remove('is-shown'); }

function attachSkillTip(el, name) {
  el.addEventListener('mouseenter', () => showSkillTip(el, name));
  el.addEventListener('mouseleave', hideSkillTip);
  el.addEventListener('focus', () => showSkillTip(el, name));
  el.addEventListener('blur', hideSkillTip);
  el.addEventListener('click', (e) => { e.stopPropagation(); showSkillTip(el, name); });
}
document.addEventListener('click', hideSkillTip);
window.addEventListener('scroll', hideSkillTip, { passive: true });

// decorate the fallback grid chips (icons + tooltips)
document.querySelectorAll('.skill-cluster').forEach((cluster) => {
  cluster.querySelectorAll('.chips li').forEach((chip, i) => {
    chip.style.setProperty('--chip-i', i);
    const name = chip.textContent.trim();
    attachSkillTip(chip, name);
    const url = SKILL_ICONS[name];
    if (!url) return;
    const img = document.createElement('img');
    img.className = 'chip__icon';
    img.src = url;
    img.alt = '';
    img.loading = 'lazy';
    img.onerror = () => img.remove(); // icon CDN miss → text-only chip
    chip.prepend(img);
  });
});

// ---------- Orbital skill system (desktop) ----------
const ORBIT_RINGS = [
  { label: 'Languages', color: '#22d3ee', f: 0.34, skills: ['C#', 'JavaScript', 'TypeScript', 'Python'] },
  { label: 'Web & Frameworks', color: '#38bdf8', f: 0.55, skills: ['React', 'Next.js', 'Node.js', 'NestJS', 'Express', 'ASP.NET', 'Phaser.js'] },
  { label: 'Data & Cloud', color: '#a78bfa', f: 0.76, skills: ['AWS', 'GCP', 'Azure', 'Apache Airflow', 'Kafka', 'Spark', 'Trino', 'Hive', 'Iceberg'] },
  { label: 'Databases, CMS & Tools', color: '#fbbf24', f: 0.96, skills: ['MongoDB', 'PostgreSQL', 'Strapi', 'Payload CMS', 'Git', 'Vite', 'Vercel'] },
];

function buildSkillsOrbit() {
  if (isMobile || reducedMotion) return; // grid remains the experience
  const orbit = document.getElementById('skillsOrbit');
  const grid = document.getElementById('skillsGrid');
  orbit.hidden = false;
  grid.classList.add('skills--replaced');

  const core = document.createElement('div');
  core.className = 'skills-orbit__core';
  core.innerHTML = '<img src="/logo.png" alt="" />';
  orbit.appendChild(core);

  ORBIT_RINGS.forEach((ring, ri) => {
    const ringEl = document.createElement('div');
    ringEl.className = 'skills-orbit__ring';
    if (ri % 2) ringEl.classList.add('skills-orbit__ring--reverse');
    ringEl.style.setProperty('--f', ring.f);
    ringEl.style.setProperty('--dur', `${46 + ri * 22}s`);
    ringEl.style.setProperty('--ring-color', ring.color);

    ring.skills.forEach((name, i) => {
      const moon = document.createElement('span');
      moon.className = 'skills-orbit__moon';
      moon.style.setProperty('--a', `${(360 / ring.skills.length) * i}deg`);
      moon.tabIndex = 0;
      moon.setAttribute('role', 'img');
      moon.setAttribute('aria-label', `${name} — ${SKILL_WHERE[name] || ''}`);

      const spin = document.createElement('span');
      spin.className = 'skills-orbit__moon-spin';
      const url = SKILL_ICONS[name];
      if (url) {
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => { img.remove(); spin.textContent = name.slice(0, 2); };
        spin.appendChild(img);
      } else {
        spin.textContent = name.slice(0, 2);
      }
      moon.appendChild(spin);
      attachSkillTip(moon, name);
      ringEl.appendChild(moon);
    });
    orbit.appendChild(ringEl);
  });

  const legend = document.createElement('div');
  legend.className = 'skills-orbit__legend';
  legend.innerHTML = ORBIT_RINGS
    .map((r) => `<span><i style="color:${r.color}"></i>${r.label}</span>`)
    .join('');
  orbit.after(legend);
}
buildSkillsOrbit();

// ---------- About stat counters ----------
const statNums = [...document.querySelectorAll('.stat__num')];
const countObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      countObserver.unobserve(entry.target);
      const target = parseInt(entry.target.dataset.count, 10);
      if (reducedMotion) {
        entry.target.textContent = target;
        continue;
      }
      const startTime = performance.now();
      const duration = 1300;
      const step = (now) => {
        const t = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        entry.target.textContent = Math.round(eased * target);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  },
  { threshold: 0.6 }
);
statNums.forEach((el) => countObserver.observe(el));

// ---------- About photo tilt ----------
const photoWrap = document.querySelector('.about__photo-wrap');
const photo = document.querySelector('.about__photo');
if (photoWrap && photo && !reducedMotion && !isMobile) {
  photoWrap.addEventListener('mousemove', (e) => {
    const rect = photoWrap.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    photo.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg) scale(1.03)`;
  });
  photoWrap.addEventListener('mouseleave', () => {
    photo.style.transform = '';
  });
}

// ---------- Back to top : rocket launch ----------
const toTop = document.getElementById('toTop');
const toTopRing = document.getElementById('toTopRing');
const RING_LENGTH = 132; // 2πr for r=21

function updateToTop() {
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const p = max > 0 ? window.scrollY / max : 0;
  toTop.classList.toggle('is-shown', window.scrollY > window.innerHeight * 0.8);
  toTopRing.style.strokeDashoffset = RING_LENGTH * (1 - p);
}
window.addEventListener('scroll', updateToTop, { passive: true });
updateToTop();

let launching = false;
toTop.addEventListener('click', () => {
  if (launching) return;
  if (reducedMotion) {
    window.scrollTo(0, 0);
    return;
  }
  launching = true;
  toTop.classList.add('is-launching');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => {
    toTop.classList.remove('is-launching');
    launching = false;
  }, 1000);
});

// ---------- Launch loader ----------
const loader = document.getElementById('loader');
const dismissLoader = () => loader.classList.add('is-done');
if (reducedMotion) {
  dismissLoader();
} else {
  window.addEventListener('load', () => setTimeout(dismissLoader, 900));
  setTimeout(dismissLoader, 4000); // never strand the visitor on the splash
}

// ---------- Shooting stars ----------
const meteorLayer = document.getElementById('meteors');
function spawnMeteor() {
  if (!document.hidden) {
    const m = document.createElement('span');
    m.className = 'meteor';
    m.style.top = `${4 + Math.random() * 36}%`;
    m.style.left = `${30 + Math.random() * 65}%`;
    m.style.animationDuration = `${0.9 + Math.random() * 0.7}s`;
    meteorLayer.appendChild(m);
    setTimeout(() => m.remove(), 2200);
  }
  setTimeout(spawnMeteor, 6000 + Math.random() * 10000);
}
if (!reducedMotion) setTimeout(spawnMeteor, 4000);

// ---------- Star-map HUD ----------
const HUD_STOPS = [
  { id: 'hero', color: '#ffd98a', label: 'Sun — Home' },
  { id: 'about', color: '#2dd4bf', label: 'About' },
  { id: 'skills', color: '#38bdf8', label: 'Skills' },
  { id: 'projects', color: '#a78bfa', label: 'Projects' },
  { id: 'education', color: '#34d399', label: 'Education' },
  { id: 'career', color: '#8b5cf6', label: 'Career' },
  { id: 'contact', color: '#fbbf24', label: 'Contact' },
];
const starHud = document.getElementById('starHud');
starHud.innerHTML =
  '<span class="star-hud__ship" aria-hidden="true">🚀</span>' +
  HUD_STOPS.map(
    (s) =>
      `<button class="star-hud__stop" style="--stop-color:${s.color}" title="${s.label}" aria-label="Fly to ${s.label}" data-target="${s.id}"></button>`
  ).join('');
hudStops = [...starHud.querySelectorAll('.star-hud__stop')];
hudShip = starHud.querySelector('.star-hud__ship');

hudStops.forEach((dot) =>
  dot.addEventListener('click', () =>
    document.getElementById(dot.dataset.target)?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  )
);

function updateStarHud(rt) {
  if (!hudStops) return; // first scroll pass runs before the HUD is built
  const current = Math.round(rt);
  hudStops.forEach((dot, i) => dot.classList.toggle('is-current', i === current));
  const first = hudStops[0], last = hudStops[hudStops.length - 1];
  const span = last.offsetTop + last.offsetHeight / 2 - (first.offsetTop + first.offsetHeight / 2);
  hudShip.style.top = `${first.offsetTop + first.offsetHeight / 2 + (rt / (HUD_STOPS.length - 1)) * span}px`;
}
updateStarHud(0);

// ---------- Clickable 3D planets ----------
const INTERACTIVE = 'a, button, img, li, input, textarea, [role="button"], [tabindex], .nav, .skills-orbit, .edu-bus, .milestone, .project-card';

function planetAt(e) {
  if (e.target.closest(INTERACTIVE)) return null;
  return solar.hitTest(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1,
    constellation.camera
  );
}

window.addEventListener('click', (e) => {
  const id = planetAt(e);
  if (id) {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }
});
window.addEventListener(
  'mousemove',
  (e) => document.body.classList.toggle('planet-hover', !!planetAt(e)),
  { passive: true }
);

// ---------- Mobile nav toggle ----------
const navToggle = document.getElementById('navToggle');
const navLinksWrap = document.getElementById('navLinks');

navToggle.addEventListener('click', () => {
  const open = navLinksWrap.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});
navLinks.forEach((l) =>
  l.addEventListener('click', () => {
    navLinksWrap.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  })
);
