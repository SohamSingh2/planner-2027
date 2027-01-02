// Motion system. Every animation in the planner uses these tokens and helpers. CSS has the same names in style.css.
const M = {
  fast: 160, base: 240, slow: 420, story: 760, stagger: 45, cascade: 400,
  snappy: 'cubic-bezier(.2,.8,.3,1)', smooth: 'cubic-bezier(.22,.9,.3,1)', bouncy: 'cubic-bezier(.3,1.55,.5,1)', out: 'cubic-bezier(.4,0,1,1)',
};
const calmQ = matchMedia('(prefers-reduced-motion:reduce)'), calm = () => calmQ.matches;
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p) } catch (e) {} };

// An open dialog covers everything outside it, so floating pieces go inside the top one.
const layer = () => [...document.querySelectorAll('dialog[open]')].pop() || document.body;

/* ---------- entrances ---------- */
const enter = (el, frames, i, o) => calm() ? el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: M.fast }) : el.animate(frames, { duration: M.slow, easing: M.smooth, delay: Math.min((i || 0) * M.stagger, M.cascade), fill: 'backwards', ...o });
const rise = (el, i) => enter(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], i);
const slide = (el, i, dir) => enter(el, [{ opacity: 0, transform: `translateX(${24 * (dir || 1)}px)` }, { opacity: 1, transform: 'none' }], i);
const pop = (el, i) => enter(el, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], i, { easing: M.bouncy });
const shake = el => { buzz([20, 40, 20]); if (!calm()) el.animate([0, -6, 6, -5, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300 }) };

// The first visit to a page builds it block by block. After that it only slides across.
const GRID = '.today,.side,.dash,.goals,.cols,.foc,.jr,.pact,.week,.tiles';
const seen = new Set();
function openView(v, dir) {
  if (seen.has(v.id)) { if (!calm()) v.animate([{ opacity: 0, transform: `translateX(${18 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: M.base, easing: M.smooth }); return }
  seen.add(v.id);
  const blocks = [], walk = p => { for (const c of p.children) c.matches(GRID) ? walk(c) : c.offsetHeight && blocks.push(c) };
  walk(v); blocks.forEach((b, i) => rise(b, i));
}

/* ---------- rolling numbers: the screen reader text is always the final value ---------- */
function roll(el, to) {
  if (el._rl) el._rl();
  const was = el.textContent; if (was === to) return;
  if (calm() || !el.offsetHeight) { el.textContent = to; return }
  const num = s => parseFloat(s.replace(/[^\d.]/g, '')) || 0, up = num(to) >= num(was), off = was.length - to.length, runs = [];
  el.textContent = '';
  [...to].forEach((c, i) => {
    const old = was[i + off] || '', s = document.createElement('span'); s.className = 'dg'; s.textContent = c; el.append(s);
    if (c === old || !/\d/.test(c)) return;
    const d = { duration: M.slow, easing: M.smooth, delay: (to.length - 1 - i) * 25, fill: 'backwards' };
    const g = document.createElement('i'); g.textContent = /\d/.test(old) ? old : ''; g.setAttribute('aria-hidden', 'true'); s.append(g);
    runs.push(s.animate([{ transform: `translateY(${up ? 100 : -100}%)` }, { transform: 'none' }], d));
  });
  el.classList.add('rolling');
  const end = el._rl = () => { el._rl = null; clearTimeout(t); el.classList.remove('rolling'); el.textContent = to };
  const t = setTimeout(end, M.slow + 200);
}

/* ---------- patching: keep elements alive between redraws so their changes can animate ---------- */
const ROW = '.task,.log,.hab,.idea,.cat,.entry,.goals>.panel,.sets>button,.chips>button,#shelf>button';
const keyOf = x => x.nodeType === 1 ? x.id || x.dataset.key || '' : '';
function patch(o, n, fresh, gone) {
  const old = [...o.childNodes].filter(x => !(x.nodeType === 1 && x.hasAttribute('data-keep')));
  const by = new Map(old.filter(keyOf).map(x => [keyOf(x), x])), free = old.filter(x => !keyOf(x)), used = new Set();
  const plan = [...n.childNodes].map(w => {
    let m; const k = keyOf(w);
    if (k) { m = by.get(k); by.delete(k) } else { const i = free.findIndex(x => x.nodeName === w.nodeName && (x.nodeType !== 1 || x.getAttribute('class')?.split(' ')[0] === w.getAttribute('class')?.split(' ')[0])); if (i >= 0) m = free.splice(i, 1)[0] }
    if (m && m.nodeName === w.nodeName) { used.add(m); return [m, w] } return [null, w];
  });
  old.forEach(x => { if (!used.has(x)) { if (x.nodeType === 1) gone.push([x, x.getBoundingClientRect()]); x.remove() } });
  let at = o.firstChild; const next = x => { while (x && x.nodeType === 1 && x.hasAttribute('data-keep')) x = x.nextSibling; return x }; at = next(at);
  for (let [m, w] of plan) {
    if (m) sync(m, w, fresh, gone); else { m = document.importNode(w, true); if (m.nodeType === 1) fresh.push(m) }
    if (m === at) at = next(at.nextSibling); else o.insertBefore(m, at);
  }
}
function sync(m, w, fresh, gone) {
  if (m.nodeType !== 1) { if (m.data !== w.data) m.data = w.data; return }
  if (m._rl) m._rl();
  if (m.isEqualNode(w)) return;
  for (const a of [...m.attributes]) if (!w.hasAttribute(a.name)) m.removeAttribute(a.name);
  for (const a of w.attributes) if (m.getAttribute(a.name) !== a.value) m.setAttribute(a.name, a.value);
  if (m.classList.contains('big') && !w.children.length && !m.children.length) { roll(m, w.textContent); return }
  patch(m, w, fresh, gone);
}
// quiet: the page is just opening, so nothing inside should animate on its own.
function render(e, html, quiet) {
  const t = document.createElement('template'); t.innerHTML = html;
  const svg = e.namespaceURI !== 'http://www.w3.org/1999/xhtml'; if (svg) { e.innerHTML = html; return }
  const go = !quiet && !calm() && e.offsetHeight, was = go ? [...e.querySelectorAll(ROW)].map(x => [x, x.getBoundingClientRect()]) : [], fresh = [], gone = [];
  patch(e, t.content, fresh, gone); if (!go) return;
  gone.filter(([x]) => x.matches(ROW)).slice(0, 6).forEach(([x, r]) => {
    if (!r.height || r.bottom < 0 || r.top > innerHeight) return; const g = x.cloneNode(true); g.removeAttribute('id'); g.classList.add('ghost'); g.inert = true;
    Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0 }); layer().append(g);
    g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(28px)' }], { duration: M.fast, easing: M.out, fill: 'forwards' }).onfinish = () => g.remove();
  });
  was.forEach(([x, r]) => { if (!x.isConnected) return; const q = x.getBoundingClientRect(), dx = r.left - q.left, dy = r.top - q.top; if (Math.abs(dx) + Math.abs(dy) > 1) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: M.slow, easing: M.smooth }) });
  fresh.slice(0, 12).forEach((x, i) => x.matches('button,.tk,.stamp') ? pop(x, i) : x.namespaceURI.endsWith('xhtml') && rise(x, i));
}

/* ---------- one moving highlight for tabs, chips and faces ---------- */
function pill(box, on) {
  if (!box) return; let p = box.querySelector(':scope>.pill');
  if (!p) { p = document.createElement('i'); p.className = 'pill'; p.setAttribute('data-keep', ''); p.setAttribute('aria-hidden', 'true'); box.prepend(p) }
  if (!on || !on.offsetWidth) { p.style.opacity = 0; p._on = false; return }
  if (!p._on) p.style.transition = 'opacity ' + M.fast + 'ms';
  Object.assign(p.style, { width: on.offsetWidth + 'px', height: on.offsetHeight + 'px', transform: `translate(${on.offsetLeft}px,${on.offsetTop}px)`, opacity: 1 });
  if (!p._on) { p._on = true; p.offsetWidth; p.style.transition = '' }
}

/* ---------- sparks: they fly to the fire when it is on screen, or burst where you tapped ---------- */
function sparks(from, to, label, n) {
  buzz(12); if (calm()) return;
  const a = from.getBoundingClientRect(), x = a.left + Math.min(a.width / 2, 40), y = a.top + a.height / 2;
  const r = to && to.offsetHeight ? to.getBoundingClientRect() : null, seen = r && r.bottom > 0 && r.top < innerHeight;
  for (let i = 0; i < (n || 12); i++) {
    const s = document.createElement('i'); s.className = 'spark s' + i % 3; s.style.left = x + 'px'; s.style.top = y + 'px'; layer().append(s);
    const t = i / (n || 12) * 6.283 + Math.random(), d = 26 + Math.random() * 38, bx = Math.cos(t) * d, by = Math.sin(t) * d;
    const ex = seen ? r.left + r.width / 2 - x + Math.random() * 24 - 12 : bx * 1.7, ey = seen ? r.top + r.height * .7 - y : by * 1.7 + 50;
    s.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${bx}px,${by}px) scale(1)`, opacity: 1, offset: .35, easing: 'cubic-bezier(.5,0,.7,.4)' }, { transform: `translate(${ex}px,${ey}px) scale(${seen ? .5 : .1})`, opacity: seen ? .9 : 0 }], { duration: M.story + Math.random() * 160, easing: M.snappy, fill: 'forwards' }).onfinish = () => s.remove();
  }
  if (label) { const e = document.createElement('div'); e.className = 'fly'; e.textContent = label; e.style.left = Math.max(10, Math.min(x - 10, innerWidth - 120)) + 'px'; e.style.top = y - 44 + 'px'; layer().append(e);
    e.animate([{ opacity: 0, transform: 'translateY(12px) scale(.7)' }, { opacity: 1, transform: 'none', offset: .25 }, { opacity: 1, transform: 'translateY(-6px)', offset: .7 }, { opacity: 0, transform: 'translateY(-20px)' }], { duration: 1100, easing: M.smooth }).onfinish = () => e.remove() }
  if (seen) setTimeout(() => to.animate([{ transform: 'none' }, { transform: 'scale(1.16,1.24)' }, { transform: 'none' }], { duration: M.slow, easing: M.bouncy }), M.story - 60);
}

/* ---------- tab bar: a drop that stretches toward where it is going, and can be dragged ---------- */
// Each edge is its own spring. The edge in front is stiffer than the one behind, which is what makes it stretch.
function liquid(box, pick) {
  const p = document.createElement('i'); p.className = 'pill'; p.setAttribute('aria-hidden', 'true'); p.style.opacity = 0; box.prepend(p);
  const E = ['l', 't', 'r', 'b'], at = {}, v = { l: 0, t: 0, r: 0, b: 0 }; let goal = null, raf = 0, last = 0, drag = null, slid = 0;
  const rect = a => ({ l: a.offsetLeft, t: a.offsetTop, r: a.offsetLeft + a.offsetWidth, b: a.offsetTop + a.offsetHeight });
  const paint = () => { p.style.width = Math.max(8, at.r - at.l) + 'px'; p.style.height = Math.max(8, at.b - at.t) + 'px'; p.style.transform = `translate(${at.l}px,${at.t}px)`; p.style.opacity = 1 };
  const jump = () => { cancelAnimationFrame(raf); raf = 0; for (const e of E) { at[e] = goal[e]; v[e] = 0 } paint() };
  const step = now => {
    let dt = Math.min(.032, (now - last) / 1000 || .016); last = now; let busy = false;
    const dx = goal.l + goal.r - at.l - at.r, dy = goal.t + goal.b - at.t - at.b, lead = { l: dx < 0, r: dx > 0, t: dy < 0, b: dy > 0 };
    for (let n = 0; n < 4; n++) for (const e of E) { const k = lead[e] ? 420 : 190, c = lead[e] ? 32 : 23; v[e] += (k * (goal[e] - at[e]) - c * v[e]) * dt / 4; at[e] += v[e] * dt / 4 }
    for (const e of E) if (Math.abs(goal[e] - at[e]) > .2 || Math.abs(v[e]) > 4) busy = true;
    if (busy) { paint(); raf = requestAnimationFrame(step) } else jump();
  };
  const to = (g, snap) => { const first = !goal; goal = g; if (first || snap || calm()) return jump(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(step) } };
  const tabs = () => [...box.querySelectorAll('a')].filter(a => a.offsetWidth), current = () => tabs().find(a => a.hasAttribute('aria-current'));
  const settle = snap => { const a = current(); if (a) to(rect(a), snap); else { p.style.opacity = 0; goal = null } };
  const over = a => tabs().forEach(x => x.classList.toggle('over', x === a));
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || getComputedStyle(box).flexDirection !== 'row') return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, a: null } });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; if (!drag.on) { if (Math.abs(e.clientX - drag.x) < 9) return; drag.on = true; box.classList.add('sliding') }
    const T = tabs(), b = box.getBoundingClientRect(), w = T[0].offsetWidth, x = Math.max(T[0].offsetLeft + w / 2, Math.min(T[T.length - 1].offsetLeft + w / 2, e.clientX - b.left)), y = rect(T[0]);
    const a = T.reduce((m, q) => Math.abs(q.offsetLeft + w / 2 - x) < Math.abs(m.offsetLeft + w / 2 - x) ? q : m);
    if (a !== drag.a) { if (drag.a) buzz(8); drag.a = a; over(a) } to({ l: x - w / 2 - 4, r: x + w / 2 + 4, t: y.t - 3, b: y.b + 3 });
  });
  const end = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.on) return; slid = Date.now(); box.classList.remove('sliding'); over(null); if (e.type === 'pointerup' && d.a && d.a !== current()) pick(d.a); else settle() };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  box.addEventListener('click', e => { if (e.isTrusted && Date.now() - slid < 350) { e.preventDefault(); e.stopPropagation() } }, true);
  return settle;
}
window.V_MOTION = 10;
