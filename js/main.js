const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function loadProfile(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  const data = await res.json();
  validateProfile(data);
  return data;
}

const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function validateProfile(data) {
  const fail = (msg) => { throw new Error(`Invalid profile data: ${msg}`); };
  if (!isObj(data) || !isObj(data.profile)) fail('profile missing');
  if (typeof data.profile.name !== 'string' || !data.profile.name) fail('profile.name');
  if (data.experience !== undefined) {
    if (!Array.isArray(data.experience)) fail('experience must be an array');
    for (const j of data.experience) {
      if (!isObj(j)) fail('experience entry');
      if (typeof j.title !== 'string' || typeof j.company !== 'string') fail('experience title/company');
      if (typeof j.start !== 'string' || !YM.test(j.start)) fail('experience start');
      if (j.end != null && (typeof j.end !== 'string' || !YM.test(j.end))) fail('experience end');
    }
  }
  for (const key of ['skills', 'projects']) {
    if (data[key] !== undefined && !Array.isArray(data[key])) fail(`${key} must be an array`);
  }
}

// Non-empty trimmed string, else undefined; non-strings count as absent.
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

function el(tag, text, attrs) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

// Only http(s) URLs from data become links; anything else is omitted (returns null).
export function link(label, href) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const a = el('a', label, { href: url.href });
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

function emailLink(address) {
  return el('a', 'Email', { href: `mailto:${encodeURIComponent(address).replace(/%40/g, '@')}` });
}

function formatMonth(ym) {
  const [y, m] = String(ym).split('-');
  return `${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

export function renderHero(root, data) {
  const nodes = [el('h1', data.profile.name)];
  const tagline = str(data.profile.tagline);
  if (tagline) nodes.push(el('p', tagline, { class: 'tagline' }));
  root.replaceChildren(...nodes);
}

export function renderAbout(root, data) {
  const about = str(data.profile.about);
  root.replaceChildren(...(about ? [el('h2', 'About'), el('p', about)] : []));
}

export function renderExperience(root, data) {
  const jobs = [...(data.experience || [])].sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
  const nodes = jobs.map((j) => {
    const item = el('article', null, { class: 'job' });
    const range = `${formatMonth(j.start)} – ${j.end ? formatMonth(j.end) : 'Present'}`;
    item.append(el('h3', j.title), el('p', `${j.company} · ${range}`, { class: 'meta' }));
    const description = str(j.description);
    if (description) item.append(el('p', description));
    return item;
  });
  root.replaceChildren(...(nodes.length ? [el('h2', 'Experience'), ...nodes] : []));
}

export function renderSkills(root, data) {
  const groups = (data.skills || []).filter((g) => isObj(g) && typeof g.group === 'string' && g.group);
  const nodes = [];
  for (const g of groups) {
    const items = (Array.isArray(g.items) ? g.items : []).map(str).filter(Boolean);
    if (!items.length) continue;
    const wrap = el('div', null, { class: 'skill-group' });
    const list = el('ul', null, { class: 'skill-list', role: 'list' });
    for (const item of items) list.append(el('li', item));
    wrap.append(el('h3', g.group), list);
    nodes.push(wrap);
  }
  root.replaceChildren(...(nodes.length ? [el('h2', 'Skills'), ...nodes] : []));
}

export function renderProjects(root, data) {
  const nodes = (data.projects || [])
    .filter((p) => isObj(p) && typeof p.name === 'string' && p.name)
    .map((p) => {
      const item = el('article', null, { class: 'project' });
      item.append(el('h3', p.name));
      const description = str(p.description);
      if (description) item.append(el('p', description));
      const anchors = (Array.isArray(p.links) ? p.links : [])
        .map((l) => isObj(l) && typeof l.label === 'string' && l.label && typeof l.url === 'string' && link(l.label, l.url))
        .filter(Boolean);
      if (anchors.length) {
        const list = el('ul', null, { class: 'project-links', role: 'list' });
        for (const a of anchors) {
          const li = el('li');
          li.append(a);
          list.append(li);
        }
        item.append(list);
      }
      return item;
    });
  root.replaceChildren(...(nodes.length ? [el('h2', 'Projects'), ...nodes] : []));
}

// Allow-list: plain same-origin relative path of [A-Za-z0-9._-] segments ending in .pdf.
export function safeResumePath(path) {
  if (typeof path !== 'string') return null;
  const segs = path.split('/');
  if (!segs.every((seg) => /^[A-Za-z0-9._-]+$/.test(seg) && !seg.startsWith('.'))) return null;
  if (!/\.pdf$/i.test(segs[segs.length - 1])) return null;
  return path;
}

export function renderResume(root, data) {
  const path = safeResumePath(data.resume);
  root.replaceChildren(...(path ? [el('h2', 'Resume'), el('a', 'Download resume (PDF)', { href: path, download: '' })] : []));
}

export function renderContact(root, data) {
  const p = data.profile;
  const list = el('ul', null, { class: 'contact-list', role: 'list' });
  const anchors = [
    p.github && link('GitHub', p.github),
    p.linkedin && link('LinkedIn', p.linkedin),
    str(p.email) && emailLink(str(p.email)),
  ];
  for (const a of anchors) {
    if (!a) continue;
    const li = el('li');
    li.append(a);
    list.append(li);
  }
  root.replaceChildren(...(list.children.length ? [el('h2', 'Contact'), list] : []));
}

export function initTheme(toggleBtn) {
  const root = document.documentElement;
  const sync = () => {
    toggleBtn.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (bg) for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute('content', bg);
  };
  sync();
  const stored = () => {
    try {
      const v = localStorage.getItem('theme');
      return v === 'light' || v === 'dark';
    } catch (e) {
      return false;
    }
  };
  const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (mq) {
    mq.addEventListener('change', (e) => {
      if (stored()) return; // an explicit choice wins over the system
      root.dataset.theme = e.matches ? 'dark' : 'light';
      sync();
    });
  }
  toggleBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    sync();
    try {
      localStorage.setItem('theme', next);
    } catch (e) {
      /* storage unavailable: choice applies to this visit only */
    }
  });
}

export function trackNavHeight(header) {
  const set = () => document.documentElement.style.setProperty('--nav-h', `${header.offsetHeight}px`);
  set();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(set).observe(header);
  else window.addEventListener('resize', set);
}

const RENDERERS = [
  ['hero', renderHero],
  ['about', renderAbout],
  ['skills', renderSkills],
  ['experience', renderExperience],
  ['projects', renderProjects],
  ['resume', renderResume],
  ['contact', renderContact],
];

export async function boot() {
  const toggle = document.getElementById('theme-toggle');
  if (toggle) initTheme(toggle);
  const header = document.querySelector('.site-header');
  if (header) trackNavHeight(header);
  try {
    const data = await loadProfile('data/profile.json');
    // Render into detached nodes first; swap in only if every section succeeds.
    const built = RENDERERS.map(([id, render]) => {
      const node = document.createElement('section');
      render(node, data);
      const target = document.getElementById(id);
      if (!target) throw new Error(`Missing section #${id}`);
      return [id, target, node];
    });
    for (const [id, target, node] of built) {
      const empty = node.childNodes.length === 0;
      target.replaceChildren(...node.childNodes);
      target.hidden = empty;
      for (const a of document.querySelectorAll(`nav a[href="#${id}"]`)) (a.closest('li') || a).hidden = empty;
    }
  } catch (e) {
    document.getElementById('fallback')?.removeAttribute('hidden');
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
