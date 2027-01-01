import * as THREE from './three.module.min.js';
export { THREE };
const bytes = s => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
export { bytes };
/* Unpacks one mesh written by the modelling script. */
export function unpack(p) {
  const q = new Uint16Array(bytes(p.p).buffer), n = new Int16Array(bytes(p.n).buffer), pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] * p.s + p.o[i % 3];
  const g = new THREE.BufferGeometry(), ib = bytes(p.i).buffer;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true));
  g.setIndex(new THREE.BufferAttribute(p.w ? new Uint32Array(ib) : new Uint16Array(ib), 1));
  if (p.c) g.setAttribute('info', new THREE.BufferAttribute(bytes(p.c), 3, true));
  return g;
}
/* Photo-studio light: soft panels around the object, used for reflections. */
export function studio(renderer, panels, ground = 0x888888, level = 1) {
  const s = new THREE.Scene(); s.background = new THREE.Color(ground).multiplyScalar(level);
  for (const [x, y, z, w, h, power, color] of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color || 0xffffff).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}
/* Canvas, camera, resize, drag with inertia, and pausing when out of sight. */
export function stage(box, { fov = 28, z = 12, exposure = 1, shadows = false } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const el = renderer.domElement; el.setAttribute('aria-hidden', 'true'); box.appendChild(el);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, .1, 100); cam.position.z = z;
  const st = { renderer, scene, cam, reduce, mx: 0, my: 0, spin: 0, tilt: 0, vx: 0, held: false, touched: 0, t: 0, fit: null, draw: null };
  let dirty = true, seen = false, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0;
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; if (st.fit) st.fit(w / h, w, h); cam.updateProjectionMatrix(); dirty = true; };
  st.size = size; st.redraw = () => { dirty = true; };
  new ResizeObserver(size).observe(box);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; dirty = true; }).observe(box);
  addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); st.mx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth / 2))); st.my = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (innerHeight / 2))); }, { passive: true });
  let px = 0, py = 0, moved = 0;
  el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
  el.addEventListener('pointerdown', e => { st.held = true; moved = 0; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', e => { if (!st.held) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy); st.vx = dx * .008; st.spin += st.vx; st.tilt = Math.max(-.6, Math.min(.6, st.tilt + dy * .005)); st.touched = performance.now(); dirty = true; });
  const up = e => { if (!st.held) return; st.held = false; el.style.cursor = 'grab'; st.touched = performance.now(); if (moved < 6 && e.type === 'pointerup' && st.tap) st.tap(e); dirty = true; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  let last = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); 
    if (seen && !document.hidden && st.draw && (!reduce || dirty)) {
      // Drops the resolution once if the phone cannot keep up.
      if (last && now - last > 45) { if (++slow > 40 && dpr > 1) { dpr = 1; slow = -1e9; size(); } } else if (slow > 0) slow--;
      if (!reduce) st.t += dt;
      if (!st.held) { st.spin += st.vx; st.vx *= .94; }
      st.draw(st.t, dt); renderer.render(scene, cam); dirty = false; st.frames = (st.frames || 0) + 1;
      if (st.frames === (reduce ? 1 : 2)) box.classList.add('ready');
    }
    last = now; requestAnimationFrame(loop);
  };
  st.start = () => { size(); if (window.__hold) return; requestAnimationFrame(loop); };
  st.step = (t, n = 1) => { size(); for (let i = 0; i < n; i++) { st.t = t; st.draw(t, .016); } renderer.render(scene, cam); };
  (window.__stages ||= []).push(st);
  return st;
}
export const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
