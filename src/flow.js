// A pipeline diagram you can read, tap and run. Horizontal on wide screens,
// vertical on phones (pure CSS). Packets drift along the links; "Run" walks a
// highlight node by node and explains each stage.

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function renderFlow(flow, idx, worldId) {
  const id = `${worldId}-flow-${idx}`;
  const parts = flow.nodes
    .map((n, i) => {
      const node = `
        <li class="flow__node" data-i="${i}">
          <button type="button" aria-controls="${id}-detail">
            <span class="flow__step">${String(i + 1).padStart(2, '0')}</span>
            <span class="flow__label">${esc(n.label)}</span>
            <span class="flow__sub">${esc(n.sub)}</span>
          </button>
        </li>`;
      const link =
        i < flow.nodes.length - 1
          ? `<li class="flow__link${flow.bidirectional ? ' flow__link--both' : ''}" aria-hidden="true" data-i="${i}"><i></i><i></i></li>`
          : '';
      return node + link;
    })
    .join('');

  return `
    <div class="flow" id="${id}" data-flow="${idx}">
      <div class="flow__head">
        <h3 class="flow__title">${esc(flow.title)}${flow.bidirectional ? ' <span class="flow__both" title="Runs both ways">⇄</span>' : ''}</h3>
        <button type="button" class="flow__run" data-run>
          <span class="flow__run-icon" aria-hidden="true">▶</span><span data-run-label>Run it</span>
        </button>
      </div>
      <ol class="flow__track">${parts}</ol>
      <p class="flow__detail" id="${id}-detail" aria-live="polite"></p>
    </div>`;
}

export function wireFlow(el, flow, { reducedMotion = false } = {}) {
  const nodes = [...el.querySelectorAll('.flow__node')];
  const links = [...el.querySelectorAll('.flow__link')];
  const detail = el.querySelector('.flow__detail');
  const runBtn = el.querySelector('[data-run]');
  const runLabel = el.querySelector('[data-run-label]');
  let timer = null;

  const select = (i, { dir = 1 } = {}) => {
    nodes.forEach((n, j) => {
      n.classList.toggle('is-active', j === i);
      n.querySelector('button').setAttribute('aria-pressed', String(j === i));
    });
    links.forEach((l) => l.classList.remove('is-hot', 'is-back'));
    const n = flow.nodes[i];
    detail.innerHTML = `<b>${esc(n.label)}.</b> ${esc(n.detail)}`;
    return dir;
  };

  const stop = (done = false) => {
    clearTimeout(timer);
    timer = null;
    el.classList.remove('is-running');
    runLabel.textContent = done ? 'Run again' : 'Run it';
  };

  // forward through every stage; two-way flows come back again
  const path = flow.nodes.map((_, i) => i);
  if (flow.bidirectional) path.push(...path.slice(0, -1).reverse());

  const run = () => {
    if (timer) return stop();
    el.classList.add('is-running');
    el.classList.remove('is-done');
    runLabel.textContent = 'Stop';
    let step = 0;
    const tick = () => {
      const i = path[step];
      const prev = path[step - 1];
      select(i);
      nodes.forEach((n, j) => n.classList.toggle('is-passed', path.slice(0, step).includes(j)));
      if (prev !== undefined) {
        const link = links[Math.min(i, prev)];
        link?.classList.add('is-hot', ...(i < prev ? ['is-back'] : []));
      }
      step++;
      if (step < path.length) timer = setTimeout(tick, reducedMotion ? 1600 : 1300);
      else {
        timer = setTimeout(() => {
          nodes.forEach((n) => n.classList.remove('is-passed'));
          el.classList.add('is-done');
          stop(true);
        }, 1300);
      }
    };
    tick();
  };

  nodes.forEach((n, i) =>
    n.querySelector('button').addEventListener('click', () => {
      stop();
      nodes.forEach((x) => x.classList.remove('is-passed'));
      select(i);
    })
  );
  runBtn.addEventListener('click', run);

  select(0);
  return { run, stop, get running() { return !!timer; } };
}
